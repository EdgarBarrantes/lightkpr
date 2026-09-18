import { MlKem768, MlKem1024 } from 'mlkem';
import type { EncryptionAlgorithm, EncryptionResult } from '../types/index';

export class EncryptionService {
  private readonly aesAlgorithm = 'AES-GCM';
  private readonly keyLength = 256;
  private readonly ivLength = 12;

  /**
   * Generates a new AES encryption key
   */
  private async generateAESKey(): Promise<CryptoKey> {
    return await window.crypto.subtle.generateKey(
      {
        name: this.aesAlgorithm,
        length: this.keyLength,
      },
      true,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Exports a CryptoKey to base64 string
   */
  private async exportKey(key: CryptoKey): Promise<string> {
    const exported = await window.crypto.subtle.exportKey('raw', key);
    return this.arrayBufferToBase64(exported);
  }

  /**
   * Imports a base64 string as AES CryptoKey
   */
  private async importAESKey(keyStr: string): Promise<CryptoKey> {
    const keyBuffer = this.base64ToArrayBuffer(keyStr);
    return await window.crypto.subtle.importKey(
      'raw',
      keyBuffer,
      this.aesAlgorithm,
      true,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Imports a raw shared secret (Uint8Array) as AES CryptoKey
   */
  private async importSharedSecretAsAESKey(sharedSecret: Uint8Array): Promise<CryptoKey> {
    return await window.crypto.subtle.importKey(
      'raw',
      sharedSecret,
      this.aesAlgorithm,
      true,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypts data using the specified algorithm
   * For ML-KEM: Uses hybrid encryption (ML-KEM for key encapsulation + AES for data encryption)
   * Returns: { encrypted: base64, key: base64, algorithm, mlkemCiphertext?: base64 }
   */
  public async encrypt(
    data: string,
    algorithm: EncryptionAlgorithm = 'AES-GCM'
  ): Promise<EncryptionResult> {
    try {
      if (algorithm === 'AES-GCM') {
        return await this.encryptWithAES(data);
      } else if (algorithm === 'ML-KEM-768' || algorithm === 'ML-KEM-1024') {
        return await this.encryptWithMLKEM(data, algorithm);
      } else {
        throw new Error(`Unsupported encryption algorithm: ${algorithm}`);
      }
    } catch (err: unknown) {
      console.error('Encryption error:', err);
      throw new Error('Encryption failed');
    }
  }

  /**
   * Encrypts data using standard AES-GCM
   */
  private async encryptWithAES(data: string): Promise<EncryptionResult> {
    const key = await this.generateAESKey();
    const iv = window.crypto.getRandomValues(new Uint8Array(this.ivLength));
    const encoded = new TextEncoder().encode(data);

    const encrypted = await window.crypto.subtle.encrypt(
      {
        name: this.aesAlgorithm,
        iv,
      },
      key,
      encoded
    );

    // Combine IV and encrypted data
    const combined = new Uint8Array(iv.length + encrypted.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(encrypted), iv.length);

    return {
      encrypted: this.arrayBufferToBase64(combined),
      key: await this.exportKey(key),
      algorithm: 'AES-GCM',
    };
  }

  /**
   * Encrypts data using ML-KEM (quantum-resistant) hybrid encryption
   * Process:
   * 1. Generate ML-KEM keypair
   * 2. Encapsulate to get shared secret
   * 3. Use shared secret as AES encryption key
   * 4. Encrypt data with AES
   * 5. Return encrypted data + ML-KEM secret key (to be split with Shamir) + ML-KEM ciphertext
   */
  private async encryptWithMLKEM(
    data: string,
    algorithm: 'ML-KEM-768' | 'ML-KEM-1024'
  ): Promise<EncryptionResult> {
    // Initialize the appropriate ML-KEM instance
    const mlkem = algorithm === 'ML-KEM-768' ? new MlKem768() : new MlKem1024();

    // Generate ML-KEM keypair
    const [publicKey, secretKey] = await mlkem.generateKeyPair();

    // Encapsulate to get ciphertext and shared secret
    const [ciphertext, sharedSecret] = await mlkem.encap(publicKey);

    // Use shared secret as AES key for data encryption
    const aesKey = await this.importSharedSecretAsAESKey(sharedSecret);
    const iv = window.crypto.getRandomValues(new Uint8Array(this.ivLength));
    const encoded = new TextEncoder().encode(data);

    const encrypted = await window.crypto.subtle.encrypt(
      {
        name: this.aesAlgorithm,
        iv,
      },
      aesKey,
      encoded
    );

    // Combine IV and encrypted data
    const combined = new Uint8Array(iv.length + encrypted.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(encrypted), iv.length);

    return {
      encrypted: this.arrayBufferToBase64(combined),
      key: this.arrayBufferToBase64(secretKey), // ML-KEM secret key (will be split via Shamir)
      algorithm,
      mlkemCiphertext: this.arrayBufferToBase64(ciphertext), // Public ciphertext
    };
  }

  /**
   * Decrypts data using the appropriate algorithm
   * Automatically detects algorithm based on presence of mlkemCiphertext
   */
  public async decrypt(
    encrypted: string,
    keyStr: string,
    algorithm: EncryptionAlgorithm = 'AES-GCM',
    mlkemCiphertext?: string
  ): Promise<string> {
    try {
      if (algorithm === 'AES-GCM') {
        return await this.decryptWithAES(encrypted, keyStr);
      } else if (algorithm === 'ML-KEM-768' || algorithm === 'ML-KEM-1024') {
        if (!mlkemCiphertext) {
          throw new Error('ML-KEM ciphertext required for quantum-resistant decryption');
        }
        return await this.decryptWithMLKEM(encrypted, keyStr, mlkemCiphertext, algorithm);
      } else {
        throw new Error(`Unsupported decryption algorithm: ${algorithm}`);
      }
    } catch (err: unknown) {
      console.error('Decryption error:', err);
      throw new Error('Decryption failed');
    }
  }

  /**
   * Decrypts data using standard AES-GCM
   */
  private async decryptWithAES(encrypted: string, keyStr: string): Promise<string> {
    const key = await this.importAESKey(keyStr);
    const data = this.base64ToArrayBuffer(encrypted);

    // Extract IV and encrypted data
    const iv = data.slice(0, this.ivLength);
    const encryptedData = data.slice(this.ivLength);

    const decrypted = await window.crypto.subtle.decrypt(
      {
        name: this.aesAlgorithm,
        iv,
      },
      key,
      encryptedData
    );

    return new TextDecoder().decode(decrypted);
  }

  /**
   * Decrypts data using ML-KEM (quantum-resistant) hybrid encryption
   * Process:
   * 1. Decapsulate ML-KEM ciphertext with secret key to get shared secret
   * 2. Use shared secret as AES key
   * 3. Decrypt data with AES
   */
  private async decryptWithMLKEM(
    encrypted: string,
    secretKeyStr: string,
    ciphertextStr: string,
    algorithm: 'ML-KEM-768' | 'ML-KEM-1024'
  ): Promise<string> {
    // Initialize the appropriate ML-KEM instance
    const mlkem = algorithm === 'ML-KEM-768' ? new MlKem768() : new MlKem1024();

    // Convert base64 strings back to Uint8Array
    const secretKey = this.base64ToArrayBuffer(secretKeyStr);
    const ciphertext = this.base64ToArrayBuffer(ciphertextStr);

    // Decapsulate to recover the shared secret
    const sharedSecret = await mlkem.decap(ciphertext, secretKey);

    // Use shared secret as AES key
    const aesKey = await this.importSharedSecretAsAESKey(sharedSecret);
    const data = this.base64ToArrayBuffer(encrypted);

    // Extract IV and encrypted data
    const iv = data.slice(0, this.ivLength);
    const encryptedData = data.slice(this.ivLength);

    // Decrypt with AES
    const decrypted = await window.crypto.subtle.decrypt(
      {
        name: this.aesAlgorithm,
        iv,
      },
      aesKey,
      encryptedData
    );

    return new TextDecoder().decode(decrypted);
  }

  /**
   * Converts ArrayBuffer to base64 string
   */
  private arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  /**
   * Converts base64 string to Uint8Array
   */
  private base64ToArrayBuffer(base64: string): Uint8Array {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
}
