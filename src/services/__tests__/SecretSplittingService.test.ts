import { describe, it, expect } from 'vitest';
import { SecretSplittingService } from '../SecretSplittingService';

describe('SecretSplittingService', () => {
  const service = new SecretSplittingService();
  const testSecret = 'my secret message';
  const totalShares = 3;
  const threshold = 2;

  describe('validateInputs', () => {
    it('should validate valid inputs', () => {
      expect(() => 
        service.validateInputs(testSecret, totalShares, threshold)
      ).not.toThrow();
    });

    it('should throw error for empty secret', () => {
      expect(() => 
        service.validateInputs('', totalShares, threshold)
      ).toThrow('Secret cannot be empty');
    });

    it('should throw error for invalid total shares', () => {
      expect(() => 
        service.validateInputs(testSecret, 1, threshold)
      ).toThrow('Total shares must be at least 2');
    });

    it('should throw error for invalid threshold', () => {
      expect(() => 
        service.validateInputs(testSecret, totalShares, 1)
      ).toThrow('Threshold must be at least 2');
    });

    it('should throw error when threshold exceeds total shares', () => {
      expect(() => 
        service.validateInputs(testSecret, 3, 4)
      ).toThrow('Threshold cannot be greater than total shares');
    });
  });

  describe('splitSecret', () => {
    it('should split secret into correct number of shares', async () => {
      const shares = await service.splitSecret(testSecret, totalShares, threshold);
      expect(shares).toHaveLength(totalShares);
      shares.forEach(share => {
        expect(share).toHaveProperty('index');
        expect(share).toHaveProperty('share');
        expect(share).toHaveProperty('qrCode');
        expect(share.qrCode).toMatch(/^data:image\/png;base64,/);
      });
    });
  });

  describe('combineShares', () => {
    it('should reconstruct secret from sufficient shares', async () => {
      const shares = await service.splitSecret(testSecret, totalShares, threshold);
      const shareStrings = shares.slice(0, threshold).map(s => s.share);
      const reconstructed = await service.combineShares(shareStrings);
      expect(reconstructed).toBe(testSecret);
    });

    it('should fail with insufficient shares', async () => {
      const shares = await service.splitSecret(testSecret, totalShares, threshold);
      const shareStrings = shares.slice(0, threshold - 1).map(s => s.share);
      await expect(service.combineShares(shareStrings)).rejects.toThrow();
    });

    it('should throw error for empty shares array', async () => {
      await expect(service.combineShares([])).rejects.toThrow('No shares provided');
    });
  });
}); 