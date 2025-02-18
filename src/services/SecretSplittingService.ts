import QRCode from 'qrcode';
import { split, combine } from 'shamir-secret-sharing';
import { SharePair } from '../types/index';

export class SecretSplittingService {
  /**
   * Splits a secret and its encryption key into multiple shares using Shamir's Secret Sharing
   */
  public async splitSecretAndKey(
    encryptedSecret: string,
    encryptionKey: string,
    numShares: number,
    threshold: number
  ): Promise<SharePair[]> {
    this.validateInputs(encryptedSecret, numShares, threshold);
    this.validateInputs(encryptionKey, numShares, threshold);

    // Split the encrypted secret
    const secretUint8Array = new TextEncoder().encode(encryptedSecret);
    const secretShares = await split(secretUint8Array, numShares, threshold);

    // Split the encryption key
    const keyUint8Array = new TextEncoder().encode(encryptionKey);
    const keyShares = await split(keyUint8Array, numShares, threshold);

    if (!secretShares || !keyShares || secretShares.length === 0 || keyShares.length === 0) {
      throw new Error('Failed to split secret and key into shares');
    }

    // Generate QR codes for share pairs
    const sharePairs = await Promise.all(secretShares.map(async (secretShare: Uint8Array, index: number) => {
      const secretBase64 = this.arrayBufferToBase64(secretShare);
      const keyBase64 = this.arrayBufferToBase64(keyShares[index]);
      
      const shareData = JSON.stringify({
        secretShare: secretBase64,
        keyShare: keyBase64
      });
      
      const qrCode = await this.generateQR(shareData);
      
      return {
        index,
        secretShare: secretBase64,
        keyShare: keyBase64,
        combinedShare: shareData,
        qrCode
      };
    }));

    return sharePairs;
  }

  /**
   * Combines shares to reconstruct the original secret and key
   */
  public async combineShares(shares: string[]): Promise<{ secret: string; key: string }> {
    if (!shares || shares.length === 0) {
      throw new Error('No shares provided');
    }

    try {
      // Parse combined shares and separate them into secret and key shares
      const secretShares: Uint8Array[] = [];
      const keyShares: Uint8Array[] = [];

      shares.forEach(share => {
        try {
          const parsed = JSON.parse(share);
          secretShares.push(this.base64ToArrayBuffer(parsed.secretShare));
          keyShares.push(this.base64ToArrayBuffer(parsed.keyShare));
        } catch (error) {
          throw new Error('Invalid share format');
        }
      });
      
      // Combine the shares
      const secretBytes = await combine(secretShares);
      const keyBytes = await combine(keyShares);
      
      if (!secretBytes || !keyBytes) {
        throw new Error('Failed to combine shares');
      }
      
      // Convert back to string
      return {
        secret: new TextDecoder().decode(secretBytes),
        key: new TextDecoder().decode(keyBytes)
      };
    } catch (error: unknown) {
      console.error('Failed to combine shares:', error);
      throw new Error('Failed to combine shares. Make sure you have enough valid shares.');
    }
  }

  /**
   * Generates a QR code for a share
   */
  private async generateQR(share: string): Promise<string> {
    try {
      return await QRCode.toDataURL(share, {
        errorCorrectionLevel: 'H',
        margin: 1,
        width: 300,
      });
    } catch (error: unknown) {
      console.error('Failed to generate QR code:', error);
      throw new Error('Failed to generate QR code');
    }
  }

  /**
   * Validates the inputs for secret splitting
   */
  public validateInputs(
    secret: string,
    totalShares: number,
    threshold: number
  ): void {
    if (!secret || secret.trim().length === 0) {
      throw new Error('Secret cannot be empty');
    }

    if (totalShares < 2) {
      throw new Error('Total shares must be at least 2');
    }

    if (threshold < 2) {
      throw new Error('Threshold must be at least 2');
    }

    if (threshold > totalShares) {
      throw new Error('Threshold cannot be greater than total shares');
    }

    if (secret.length > 1000) {
      throw new Error('Secret is too long (max 1000 characters)');
    }
  }

  /**
   * Converts an ArrayBuffer to base64 string
   */
  private arrayBufferToBase64(buffer: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < buffer.length; i++) {
      binary += String.fromCharCode(buffer[i]);
    }
    return btoa(binary);
  }

  /**
   * Converts a base64 string to ArrayBuffer
   */
  private base64ToArrayBuffer(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
}
