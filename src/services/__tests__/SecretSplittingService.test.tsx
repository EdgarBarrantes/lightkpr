import { SecretSplittingService } from '../SecretSplittingService';
import { vi, describe, it, expect } from 'vitest';

describe('SecretSplittingService', () => {
  const service = new SecretSplittingService();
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
  });

  describe('combineShares', () => {
    it('should throw error for empty shares array', async () => {
      await expect(service.combineShares([])).rejects.toThrow();
    });
  });
}); 