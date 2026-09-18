// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { EncryptionService } from '../EncryptionService';

const service = new EncryptionService();

describe('EncryptionService', () => {
  it('round-trips text with AES-256-GCM', async () => {
    const { encrypted, key, algorithm } = await service.encrypt('hello beacon');
    expect(algorithm).toBe('AES-GCM');
    expect(await service.decrypt(encrypted, key)).toBe('hello beacon');
  });

  it('round-trips text with the ML-KEM hybrid scheme', async () => {
    for (const algorithm of ['ML-KEM-768', 'ML-KEM-1024'] as const) {
      const result = await service.encrypt('quantum beacon', algorithm);
      expect(result.algorithm).toBe(algorithm);
      expect(result.mlkemCiphertext).toBeTruthy();
      expect(await service.decrypt(result.encrypted, result.key, algorithm, result.mlkemCiphertext)).toBe('quantum beacon');
    }
  });

  it('fails to decrypt ML-KEM data without the ciphertext', async () => {
    const result = await service.encrypt('x', 'ML-KEM-768');
    await expect(service.decrypt(result.encrypted, result.key, 'ML-KEM-768')).rejects.toThrow('Decryption failed');
  });

  it('rejects a wrong key and tampered ciphertext', async () => {
    const { encrypted, key } = await service.encrypt('secret');
    const otherKey = await service.generateRawKey();
    await expect(service.decrypt(encrypted, otherKey)).rejects.toThrow('Decryption failed');

    const bytes = service.base64ToArrayBuffer(encrypted);
    bytes[bytes.length - 1] ^= 0xff;
    await expect(service.decrypt(service.arrayBufferToBase64(bytes), key)).rejects.toThrow('Decryption failed');
  });

  it('round-trips raw bytes (file attachments) and prepends a fresh IV', async () => {
    const key = await service.generateRawKey();
    const data = new Uint8Array(10000).map((_, i) => i % 251);
    const a = await service.encryptBytes(data, key);
    const b = await service.encryptBytes(data, key);
    expect(a.byteLength).toBe(data.byteLength + 12 + 16);
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(false);
    expect(Buffer.from(await service.decryptBytes(a, key)).equals(Buffer.from(data))).toBe(true);
    await expect(service.decryptBytes(new Uint8Array(5), key)).rejects.toThrow();
  });

  it('hashes keys with SHA-256 so the server never learns the key', async () => {
    const key = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
    const hash = await service.hashKey(key);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(key);
    expect(await service.hashKey(key)).toBe(hash);
    expect(await service.hashKey(key + 'x')).not.toBe(hash);
  });
});
