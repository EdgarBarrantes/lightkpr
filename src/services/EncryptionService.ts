export class EncryptionService {
  private readonly algorithm = 'AES-GCM';
  private readonly keyLength = 256;
  private readonly ivLength = 12;

  /**
   * Generates a new encryption key
   */
  private async generateKey(): Promise<CryptoKey> {
    return await window.crypto.subtle.generateKey(
      {
        name: this.algorithm,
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
   * Imports a base64 string as CryptoKey
   */
  private async importKey(keyStr: string): Promise<CryptoKey> {
    const keyBuffer = this.base64ToArrayBuffer(keyStr);
    return await window.crypto.subtle.importKey(
      'raw',
      keyBuffer,
      this.algorithm,
      true,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypts data using AES-GCM
   * Returns: { encrypted: base64, key: base64 }
   */
  public async encrypt(data: string): Promise<{ encrypted: string; key: string }> {
    try {
      const key = await this.generateKey();
      const iv = window.crypto.getRandomValues(new Uint8Array(this.ivLength));
      const encoded = new TextEncoder().encode(data);

      const encrypted = await window.crypto.subtle.encrypt(
        {
          name: this.algorithm,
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
      };
    } catch (err: unknown) {
      throw new Error('Encryption failed');
    }
  }

  /**
   * Decrypts data using AES-GCM
   */
  public async decrypt(encrypted: string, keyStr: string): Promise<string> {
    try {
      const key = await this.importKey(keyStr);
      const data = this.base64ToArrayBuffer(encrypted);

      // Extract IV and encrypted data
      const iv = data.slice(0, this.ivLength);
      const encryptedData = data.slice(this.ivLength);

      const decrypted = await window.crypto.subtle.decrypt(
        {
          name: this.algorithm,
          iv,
        },
        key,
        encryptedData
      );

      return new TextDecoder().decode(decrypted);
    } catch (err: unknown) {
      throw new Error('Decryption failed');
    }
  }

  /**
   * Converts ArrayBuffer to base64 string
   */
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  /**
   * Converts base64 string to ArrayBuffer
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

