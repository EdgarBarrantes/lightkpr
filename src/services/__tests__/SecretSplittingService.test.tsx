// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { SecretSplittingService } from '../SecretSplittingService';
import { EncryptionService } from '../EncryptionService';

describe('SecretSplittingService', () => {
  const service = new SecretSplittingService();
  const encryption = new EncryptionService();
  const testSecret = 'test-secret';
  const totalShares = 5;
  const threshold = 3;

  describe('validateInputs', () => {
    it('should validate valid inputs', () => {
      expect(() => service.validateInputs(testSecret, totalShares, threshold)).not.toThrow();
    });

    it('should throw on empty secret', () => {
      expect(() => service.validateInputs('', totalShares, threshold)).toThrow();
    });

    it('should throw on invalid threshold', () => {
      expect(() => service.validateInputs(testSecret, totalShares, 1)).toThrow();
      expect(() => service.validateInputs(testSecret, totalShares, totalShares + 1)).toThrow();
    });

    it('should throw on threshold greater than total shares', () => {
      expect(() => service.validateInputs(testSecret, 3, 4)).toThrow();
    });

    it('should reject too many shares and oversized secrets', () => {
      expect(() => service.validateInputs(testSecret, 21, 2)).toThrow();
      expect(() => service.validateInputs('x'.repeat(10001), 3, 2)).toThrow();
    });
  });

  describe('split and combine', () => {
    it('should throw error for empty shares array', async () => {
      await expect(service.combineShares([])).rejects.toThrow();
    });

    it('restores an AES beacon from any threshold of shares', async () => {
      const { encrypted, key, algorithm } = await encryption.encrypt('the family vault code is 4711');
      const shares = await service.splitSecretAndKey(encrypted, key, 4, 2, { algorithm });
      expect(shares).toHaveLength(4);
      shares.forEach((s) => expect(s.qrCode).toMatch(/^data:image\/png/));

      const combined = await service.combineShares([shares[3].combinedShare, shares[1].combinedShare]);
      expect(combined.algorithm).toBe('AES-GCM');
      expect(await encryption.decrypt(combined.secret, combined.key, combined.algorithm, combined.mlkemCiphertext)).toBe('the family vault code is 4711');
    });

    it('carries ML-KEM metadata inside every share so recovery needs no server', async () => {
      const result = await encryption.encrypt('post-quantum beacon', 'ML-KEM-768');
      const shares = await service.splitSecretAndKey(result.encrypted, result.key, 3, 2, {
        algorithm: result.algorithm,
        mlkemCiphertext: result.mlkemCiphertext,
      });
      for (const share of shares) {
        const doc = JSON.parse(share.combinedShare);
        expect(doc.algorithm).toBe('ML-KEM-768');
        expect(doc.mlkemCiphertext).toBe(result.mlkemCiphertext);
        expect(share.qrCode).toBe('');
      }
      const combined = await service.combineShares([shares[0].combinedShare, shares[2].combinedShare]);
      expect(await encryption.decrypt(combined.secret, combined.key, combined.algorithm, combined.mlkemCiphertext)).toBe('post-quantum beacon');
    });

    it('rejects shares from different beacons and malformed input', async () => {
      const a = await encryption.encrypt('a');
      const b = await encryption.encrypt('b', 'ML-KEM-768');
      const sharesA = await service.splitSecretAndKey(a.encrypted, a.key, 2, 2, { algorithm: a.algorithm });
      const sharesB = await service.splitSecretAndKey(b.encrypted, b.key, 2, 2, { algorithm: b.algorithm, mlkemCiphertext: b.mlkemCiphertext });
      await expect(service.combineShares([sharesA[0].combinedShare, sharesB[0].combinedShare])).rejects.toThrow('same beacon');
      await expect(service.combineShares(['not json', sharesA[0].combinedShare])).rejects.toThrow('Invalid share format');
      expect(() => service.parseShare('{"secretShare":"x"}')).toThrow('Invalid share format');
      expect(() => service.parseShare('{"secretShare":"x","keyShare":"y","algorithm":"ROT13"}')).toThrow('Unsupported');
    });

    it('accepts legacy (v1) shares without metadata and de-duplicates', async () => {
      const { encrypted, key } = await encryption.encrypt('legacy');
      const shares = await service.splitSecretAndKey(encrypted, key, 2, 2);
      const legacy = shares.map((s) => {
        const { secretShare, keyShare } = JSON.parse(s.combinedShare);
        return JSON.stringify({ secretShare, keyShare });
      });
      expect(service.canonicalShare(legacy[0])).toBe(service.canonicalShare(` ${legacy[0]} `));
      const combined = await service.combineShares(legacy);
      expect(await encryption.decrypt(combined.secret, combined.key)).toBe('legacy');
    });
  });
});
