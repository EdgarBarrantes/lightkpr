import Arweave from 'arweave';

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
   * Uploads a file to Arweave
   * Note: In production, this should be called from a server-side function
   * as it requires a wallet with AR tokens to pay for storage
   *
   * @param file - The file to upload (should already be encrypted)
   * @param metadata - Optional metadata to attach to the transaction
   * @returns Transaction ID that can be used to retrieve the file
   */
  public async uploadFile(
    file: File,
    metadata?: { [key: string]: string }
  ): Promise<string> {
    try {
      // Read file as array buffer
      const fileBuffer = await file.arrayBuffer();
      const data = new Uint8Array(fileBuffer);

      // For production use, you would need:
      // 1. A server-side API endpoint that handles this
      // 2. A wallet with AR tokens loaded from secure environment variables
      // 3. Proper transaction signing

      // This is a simplified client-side implementation for demonstration
      // In a real app, you'd call a backend API here instead

      const walletKey = this.getWalletKey();
      if (!walletKey) {
        throw new Error(
          'Arweave wallet not configured. Please set up server-side upload handling.'
        );
      }

      // Create transaction
      const transaction = await this.getArweave().createTransaction({
        data,
      }, walletKey);

      // Add tags for metadata
      transaction.addTag('Content-Type', file.type || 'application/octet-stream');
      transaction.addTag('File-Name', file.name);
      transaction.addTag('App-Name', 'LightKPR');
      transaction.addTag('App-Version', '1.0');

      // Add custom metadata tags
      if (metadata) {
        Object.entries(metadata).forEach(([key, value]) => {
          transaction.addTag(key, value);
        });
      }

      // Sign transaction
      await this.getArweave().transactions.sign(transaction, walletKey);

      // Submit transaction
      const response = await this.getArweave().transactions.post(transaction);

      if (response.status !== 200) {
        throw new Error(`Upload failed with status ${response.status}`);
      }

      // Return transaction ID
      return transaction.id;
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
   * Gets wallet key from environment variables
   * In production, this should be handled server-side
   *
   * @private
   */
  private getWalletKey(): any {
    // Check for wallet key in environment variables
    const walletKeyString = import.meta.env.VITE_ARWEAVE_WALLET_KEY;

    if (!walletKeyString) {
      return null;
    }

    try {
      return JSON.parse(walletKeyString);
    } catch {
      console.error('Invalid wallet key format');
      return null;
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
    return /^[a-zA-Z0-9_-]{43}$/.test(transactionId);
  }

  /**
   * Creates a mock upload for development/testing
   * Returns a simulated transaction ID
   *
   * @param file - The file to "upload"
   * @returns A mock transaction ID
   */
  public async mockUpload(file: File): Promise<string> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Generate a mock transaction ID (43 chars, base64url-like)
    const mockId = 'MOCK_' + btoa(file.name + Date.now()).substring(0, 38).replace(/[+/=]/g, '_');

    console.warn('Using mock Arweave upload. File not actually uploaded:', file.name);

    return mockId;
  }
}
