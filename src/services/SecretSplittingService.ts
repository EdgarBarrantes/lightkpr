import QRCode from 'qrcode';
import { split, combine } from 'shamir-secret-sharing';
import type { CombinedShares, EncryptionAlgorithm, ShareMetadata, SharePair } from '../types/index';

/** Maximum characters we try to fit into a QR code (error correction level H). */
const QR_MAX_CHARS = 1800;
export const MAX_SECRET_LENGTH = 10000;
export const MIN_SHARES = 2;
export const MAX_SHARES = 20;

const ALGORITHMS: EncryptionAlgorithm[] = ['AES-GCM', 'ML-KEM-768', 'ML-KEM-1024'];

/** Shape of the JSON document that lives on each printed share / QR code. */
export interface ShareDocument extends ShareMetadata {
  v?: number;
  secretShare: string;
  keyShare: string;
}

export class SecretSplittingService {
  /**
   * Splits the encrypted beacon and its key into `numShares` shares of which `threshold`
   * are needed to restore. Every share carries the metadata needed to decrypt without the
   * server (algorithm and, for ML-KEM, the public ciphertext).
   */
  public async splitSecretAndKey(
    encryptedSecret: string,
    encryptionKey: string,
    numShares: number,
    threshold: number,
    metadata: ShareMetadata = { algorithm: 'AES-GCM' }
  ): Promise<SharePair[]> {
    this.validateInputs(encryptedSecret, numShares, threshold, 'secret');
    this.validateInputs(encryptionKey, numShares, threshold, 'key');

    const secretShares = await split(new TextEncoder().encode(encryptedSecret), numShares, threshold);
    const keyShares = await split(new TextEncoder().encode(encryptionKey), numShares, threshold);

    if (!secretShares || !keyShares || secretShares.length !== numShares || keyShares.length !== numShares) {
      throw new Error('Failed to split beacon and key into shares');
    }

    return Promise.all(
      secretShares.map(async (secretShare: Uint8Array, index: number) => {
        const document: ShareDocument = {
          v: 2,
          secretShare: this.arrayBufferToBase64(secretShare),
          keyShare: this.arrayBufferToBase64(keyShares[index]),
          algorithm: metadata.algorithm,
        };
        if (metadata.mlkemCiphertext) {
          document.mlkemCiphertext = metadata.mlkemCiphertext;
        }
        const combinedShare = JSON.stringify(document);

        let qrCode = '';
        if (combinedShare.length <= QR_MAX_CHARS) {
          try {
            qrCode = await this.generateQR(combinedShare);
          } catch (error) {
            console.warn(`Failed to generate QR code for share ${index + 1}:`, error);
          }
        }

        return {
          index,
          secretShare: document.secretShare,
          keyShare: document.keyShare,
          combinedShare,
          qrCode,
          algorithm: metadata.algorithm,
          mlkemCiphertext: metadata.mlkemCiphertext,
        };
      })
    );
  }

  /** Parses and validates a single share document (JSON text from a QR code or PDF). */
  public parseShare(text: string): ShareDocument {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text.trim());
    } catch {
      throw new Error('Invalid share format');
    }
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid share format');
    }
    const doc = parsed as Record<string, unknown>;
    if (typeof doc.secretShare !== 'string' || typeof doc.keyShare !== 'string') {
      throw new Error('Invalid share format');
    }
    const algorithm = (doc.algorithm as EncryptionAlgorithm | undefined) ?? 'AES-GCM';
    if (!ALGORITHMS.includes(algorithm)) {
      throw new Error('Unsupported encryption algorithm in share');
    }
    if (doc.mlkemCiphertext !== undefined && typeof doc.mlkemCiphertext !== 'string') {
      throw new Error('Invalid share format');
    }
    const result: ShareDocument = {
      v: typeof doc.v === 'number' ? doc.v : 1,
      secretShare: doc.secretShare,
      keyShare: doc.keyShare,
      algorithm,
    };
    if (doc.mlkemCiphertext) {
      result.mlkemCiphertext = doc.mlkemCiphertext;
    }
    return result;
  }

  /** Canonical JSON for a share, used to de-duplicate shares entered twice. */
  public canonicalShare(text: string): string {
    return JSON.stringify(this.parseShare(text));
  }

  /**
   * Combines share documents back into the encrypted beacon and its key. All shares must
   * agree on the encryption metadata.
   */
  public async combineShares(shares: string[]): Promise<CombinedShares> {
    if (!shares || shares.length === 0) {
      throw new Error('No shares provided');
    }
    if (shares.length < MIN_SHARES) {
      throw new Error('At least two shares are required');
    }

    let documents: ShareDocument[];
    try {
      documents = shares.map((s) => this.parseShare(s));
    } catch {
      throw new Error('Invalid share format');
    }

    const first = documents[0];
    for (const doc of documents) {
      if (doc.algorithm !== first.algorithm || doc.mlkemCiphertext !== first.mlkemCiphertext) {
        throw new Error('These shares do not belong to the same beacon');
      }
    }

    try {
      const secretBytes = await combine(documents.map((d) => this.base64ToArrayBuffer(d.secretShare)));
      const keyBytes = await combine(documents.map((d) => this.base64ToArrayBuffer(d.keyShare)));
      if (!secretBytes || !keyBytes) {
        throw new Error('Failed to combine shares');
      }
      return {
        secret: new TextDecoder().decode(secretBytes),
        key: new TextDecoder().decode(keyBytes),
        algorithm: first.algorithm,
        mlkemCiphertext: first.mlkemCiphertext,
      };
    } catch (error: unknown) {
      console.error('Failed to combine shares:', error);
      throw new Error('Failed to combine shares. Make sure you have enough valid shares.');
    }
  }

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

  /** Validates user input before splitting. */
  public validateInputs(
    secret: string,
    totalShares: number,
    threshold: number,
    type: 'secret' | 'key' = 'secret'
  ): void {
    if (!secret || secret.trim().length === 0) {
      throw new Error(`${type === 'secret' ? 'Secret' : 'Encryption key'} cannot be empty`);
    }
    if (!Number.isInteger(totalShares) || totalShares < MIN_SHARES) {
      throw new Error(`Total shares must be at least ${MIN_SHARES}`);
    }
    if (totalShares > MAX_SHARES) {
      throw new Error(`Total shares cannot exceed ${MAX_SHARES}`);
    }
    if (!Number.isInteger(threshold) || threshold < MIN_SHARES) {
      throw new Error(`Threshold must be at least ${MIN_SHARES}`);
    }
    if (threshold > totalShares) {
      throw new Error('Threshold cannot be greater than total shares');
    }
    if (type === 'secret' && secret.length > MAX_SECRET_LENGTH) {
      throw new Error(`Secret is too long (max ${MAX_SECRET_LENGTH} characters)`);
    }
  }

  private arrayBufferToBase64(buffer: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < buffer.length; i++) {
      binary += String.fromCharCode(buffer[i]);
    }
    return btoa(binary);
  }

  private base64ToArrayBuffer(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
}
