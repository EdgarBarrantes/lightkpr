import { MlKem768, MlKem1024 } from 'mlkem';
import type { EncryptionAlgorithm, EncryptionResult } from '../types/index';

const AES_ALGORITHM = 'AES-GCM';
const AES_KEY_LENGTH = 256;
const IV_LENGTH = 12;

/**
 * All cryptography happens in the browser with the Web Crypto API.
 *
 * - The beacon text is encrypted with AES-256-GCM under a random key.
 * - That key (or, for ML-KEM beacons, the ML-KEM secret key) is what gets split with
 *   Shamir's Secret Sharing together with the ciphertext.
 * - Attached files are encrypted with a separate random AES-256-GCM key that travels
 *   inside the encrypted beacon payload.
 * - The server only ever sees a SHA-256 digest of the beacon key (see hashKey).
 */
export class EncryptionService {
  private get subtle(): SubtleCrypto {
    const c = globalThis.crypto;
    if (!c || !c.subtle) {
      throw new Error('Web Crypto is not available in this environment');
    }
    return c.subtle;
  }

  private randomBytes(length: number): Uint8Array {
    return globalThis.crypto.getRandomValues(new Uint8Array(length));
  }

  /** Generates a random AES-256 key and returns it base64 encoded. */
  public async generateRawKey(): Promise<string> {
    const key = await this.subtle.generateKey({ name: AES_ALGORITHM, length: AES_KEY_LENGTH }, true, ['encrypt', 'decrypt']);
    const exported = await this.subtle.exportKey('raw', key);
    return this.arrayBufferToBase64(exported);
  }

  private async importAESKey(rawKey: Uint8Array): Promise<CryptoKey> {
    if (rawKey.byteLength !== 32) {
      throw new Error('Invalid key length');
    }
    return this.subtle.importKey('raw', rawKey, AES_ALGORITHM, false, ['encrypt', 'decrypt']);
  }

  /**
   * SHA-256 hex digest of a key string. This is the only key material that is ever sent to
   * the server (secrets.verification_hash); it lets the client verify a restored key without
   * revealing it.
   */
  public async hashKey(keyStr: string): Promise<string> {
    const digest = await this.subtle.digest('SHA-256', new TextEncoder().encode(keyStr));
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  // ---------------------------------------------------------------------------
  // Raw bytes (used for file attachments)
  // ---------------------------------------------------------------------------

  /** AES-256-GCM encrypts bytes. Output is IV (12 bytes) || ciphertext+tag. */
  public async encryptBytes(data: Uint8Array, keyStr: string): Promise<Uint8Array> {
    const key = await this.importAESKey(this.base64ToArrayBuffer(keyStr));
    const iv = this.randomBytes(IV_LENGTH);
    const encrypted = await this.subtle.encrypt({ name: AES_ALGORITHM, iv }, key, data);
    return this.concat(iv, new Uint8Array(encrypted));
  }

  /** Reverses encryptBytes. Throws on tampering (GCM authentication failure). */
  public async decryptBytes(data: Uint8Array, keyStr: string): Promise<Uint8Array> {
    if (data.byteLength <= IV_LENGTH) {
      throw new Error('Ciphertext too short');
    }
    const key = await this.importAESKey(this.base64ToArrayBuffer(keyStr));
    const iv = data.slice(0, IV_LENGTH);
    const body = data.slice(IV_LENGTH);
    const decrypted = await this.subtle.decrypt({ name: AES_ALGORITHM, iv }, key, body);
    return new Uint8Array(decrypted);
  }

  // ---------------------------------------------------------------------------
  // Beacon text
  // ---------------------------------------------------------------------------

  /**
   * Encrypts a string.
   * AES-GCM: returns the base64 AES key.
   * ML-KEM: hybrid scheme. A fresh ML-KEM key pair is generated, the encapsulated shared
   * secret becomes the AES key, and the ML-KEM *secret key* is returned as `key` (to be
   * split with Shamir) together with the public `mlkemCiphertext`.
   */
  public async encrypt(data: string, algorithm: EncryptionAlgorithm = 'AES-GCM'): Promise<EncryptionResult> {
    try {
      if (algorithm === 'AES-GCM') {
        const key = await this.generateRawKey();
        const encrypted = await this.encryptBytes(new TextEncoder().encode(data), key);
        return { encrypted: this.arrayBufferToBase64(encrypted), key, algorithm };
      }
      if (algorithm === 'ML-KEM-768' || algorithm === 'ML-KEM-1024') {
        const mlkem = algorithm === 'ML-KEM-768' ? new MlKem768() : new MlKem1024();
        const [publicKey, secretKey] = await mlkem.generateKeyPair();
        const [ciphertext, sharedSecret] = await mlkem.encap(publicKey);
        const aesKey = this.arrayBufferToBase64(sharedSecret);
        const encrypted = await this.encryptBytes(new TextEncoder().encode(data), aesKey);
        return {
          encrypted: this.arrayBufferToBase64(encrypted),
          key: this.arrayBufferToBase64(secretKey),
          algorithm,
          mlkemCiphertext: this.arrayBufferToBase64(ciphertext),
        };
      }
      throw new Error(`Unsupported encryption algorithm: ${algorithm}`);
    } catch (err: unknown) {
      console.error('Encryption error:', err);
      throw new Error('Encryption failed');
    }
  }

  /** Decrypts data produced by encrypt(). */
  public async decrypt(
    encrypted: string,
    keyStr: string,
    algorithm: EncryptionAlgorithm = 'AES-GCM',
    mlkemCiphertext?: string
  ): Promise<string> {
    try {
      let aesKey = keyStr;
      if (algorithm === 'ML-KEM-768' || algorithm === 'ML-KEM-1024') {
        if (!mlkemCiphertext) {
          throw new Error('ML-KEM ciphertext required for quantum-resistant decryption');
        }
        const mlkem = algorithm === 'ML-KEM-768' ? new MlKem768() : new MlKem1024();
        const sharedSecret = await mlkem.decap(this.base64ToArrayBuffer(mlkemCiphertext), this.base64ToArrayBuffer(keyStr));
        aesKey = this.arrayBufferToBase64(sharedSecret);
      } else if (algorithm !== 'AES-GCM') {
        throw new Error(`Unsupported decryption algorithm: ${algorithm}`);
      }
      const plain = await this.decryptBytes(this.base64ToArrayBuffer(encrypted), aesKey);
      return new TextDecoder().decode(plain);
    } catch (err: unknown) {
      console.error('Decryption error:', err);
      throw new Error('Decryption failed');
    }
  }

  // ---------------------------------------------------------------------------
  // Encoding helpers
  // ---------------------------------------------------------------------------

  private concat(a: Uint8Array, b: Uint8Array): Uint8Array {
    const out = new Uint8Array(a.length + b.length);
    out.set(a);
    out.set(b, a.length);
    return out;
  }

  public arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  public base64ToArrayBuffer(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
}
