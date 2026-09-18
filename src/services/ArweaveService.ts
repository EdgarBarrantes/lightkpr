import Arweave from 'arweave';
import { supabase } from '../config/supabase';

/**
 * Service for interacting with Arweave decentralized storage
 * Handles file uploads and downloads to/from the Arweave blockchain
 */
export class ArweaveService {
  private arweave: Arweave | null = null;

  /**
   * Lazily initialize Arweave client to avoid SSR issues
   */
  private getArweave(): Arweave {
    if (!this.arweave) {
      this.arweave = Arweave.init({
        host: 'arweave.net',
        port: 443,
        protocol: 'https',
      });
    }
    return this.arweave;
  }

  /**
   * Uploads a file to Arweave via backend API
   * The backend handles wallet signing and payment
   *
   * @param file - The file to upload (should already be encrypted)
   * @param metadata - Optional metadata to attach to the transaction
   * @returns Transaction ID that can be used to retrieve the file
   */
  public async uploadFile(
    file: File,
    metadata?: { [key: string]: string }
  ): Promise<string> {
    return this.uploadBytes(new Uint8Array(await file.arrayBuffer()), file.name, file.type, metadata);
  }

  /**
   * Uploads raw (already encrypted) bytes to Arweave via the backend API.
   */
  public async uploadBytes(
    bytes: Uint8Array,
    fileName: string,
    fileType = 'application/octet-stream',
    metadata?: { [key: string]: string }
  ): Promise<string> {
    try {
      // Get auth session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error('User not authenticated. Please sign in to upload files.');
      }

      let binary = '';
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      const base64Data = btoa(binary);

      // Call backend API
      const response = await fetch('/api/upload-to-arweave', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          fileData: base64Data,
          fileName,
          fileType,
          metadata,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || error.message || 'Upload failed');
      }

      const result = await response.json();

      // Log if this was a mock upload
      if (result.mock) {
        console.warn(`[MOCK UPLOAD] File not actually uploaded to Arweave. Transaction ID: ${result.transactionId}`);
      } else {
        console.log(`Successfully uploaded to Arweave: ${result.transactionId}`);
      }

      return result.transactionId;

    } catch (error) {
      console.error('Arweave upload error:', error);
      throw new Error(
        error instanceof Error
          ? `Failed to upload to Arweave: ${error.message}`
          : 'Failed to upload to Arweave'
      );
    }
  }

  /**
   * Downloads a file from Arweave using its transaction ID
   * This is free and works client-side
   *
   * @param transactionId - The Arweave transaction ID
   * @returns The file data as a Blob
   */
  public async downloadFile(transactionId: string): Promise<Blob> {
    try {
      // Get transaction data
      const data = await this.getArweave().transactions.getData(transactionId, {
        decode: true,
        string: false,
      });

      // Get transaction metadata to determine content type
      const transaction = await this.getArweave().transactions.get(transactionId);
      const tags = transaction.tags.reduce((acc, tag) => {
        acc[tag.name] = tag.value;
        return acc;
      }, {} as { [key: string]: string });

      const contentType = tags['Content-Type'] || 'application/octet-stream';

      // Convert to Blob
      const blob = new Blob([data as Uint8Array], { type: contentType });

      return blob;
    } catch (error) {
      console.error('Arweave download error:', error);
      throw new Error(
        error instanceof Error
          ? `Failed to download from Arweave: ${error.message}`
          : 'Failed to download from Arweave'
      );
    }
  }

  /**
   * Gets the Arweave transaction URL for a given transaction ID
   *
   * @param transactionId - The Arweave transaction ID
   * @returns The public URL to access the file
   */
  public getTransactionUrl(transactionId: string): string {
    return `https://arweave.net/${transactionId}`;
  }

  /**
   * Checks if a transaction has been confirmed on the Arweave network
   * Transactions can take 5-15 minutes to confirm
   *
   * @param transactionId - The Arweave transaction ID
   * @returns Confirmation status
   */
  public async getTransactionStatus(
    transactionId: string
  ): Promise<{ confirmed: boolean; blockHeight?: number }> {
    try {
      const status = await this.getArweave().transactions.getStatus(transactionId);

      return {
        confirmed: status.confirmed !== null,
        blockHeight: status.confirmed?.block_height,
      };
    } catch (error) {
      console.error('Error checking transaction status:', error);
      return { confirmed: false };
    }
  }

  /**
   * Estimates the cost of uploading data to Arweave
   *
   * @param bytes - Size of data in bytes
   * @returns Estimated cost in AR tokens
   */
  public async estimateCost(bytes: number): Promise<string> {
    try {
      const winston = await this.getArweave().transactions.getPrice(bytes);
      const ar = this.getArweave().ar.winstonToAr(winston);
      return ar;
    } catch (error) {
      console.error('Error estimating cost:', error);
      throw new Error('Failed to estimate upload cost');
    }
  }

  /**
   * Validates an Arweave transaction ID format
   *
   * @param transactionId - The transaction ID to validate
   * @returns Whether the ID is valid
   */
  public isValidTransactionId(transactionId: string): boolean {
    // Arweave transaction IDs are 43 characters long and base64url encoded
    // Also allow TEST_ prefix for mock uploads
    return /^[a-zA-Z0-9_-]{43}$/.test(transactionId) || /^TEST_[a-zA-Z0-9_-]{38}$/.test(transactionId);
  }
}
