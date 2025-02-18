import { test, expect } from '@playwright/test';
import { SecretSplittingService } from '../services/SecretSplittingService';
import { EncryptionService } from '../services/EncryptionService';

test.describe('Secret Recovery', () => {
  const secretSplittingService = new SecretSplittingService();
  const encryptionService = new EncryptionService();
  const testSecret = 'This is a test secret';

  test('should recover secret with sufficient shares', async ({ page }) => {
    // Generate test shares
    const { encrypted, key } = await encryptionService.encrypt(testSecret);
    const shares = await secretSplittingService.splitSecret(encrypted, 3, 2);

    // Go to recovery page
    await page.goto('/recover');

    // Enter first share
    await page.fill('textarea', shares[0].share);
    await page.press('textarea', 'Enter');

    // Enter second share
    await page.fill('textarea', shares[1].share);
    await page.press('textarea', 'Enter');

    // Enter verification hash
    await page.fill('input#verificationHash', key);

    // Click recover button
    await page.click('button:has-text("Recover Secret")');

    // Verify the recovered secret
    await expect(page.locator('text=' + testSecret)).toBeVisible();
  });

  test('should show error with insufficient shares', async ({ page }) => {
    // Generate test shares
    const { encrypted, key } = await encryptionService.encrypt(testSecret);
    const shares = await secretSplittingService.splitSecret(encrypted, 3, 2);

    await page.goto('/recover');

    // Enter only one share
    await page.fill('textarea', shares[0].share);
    await page.press('textarea', 'Enter');

    // Enter verification hash
    await page.fill('input#verificationHash', key);

    // Click recover button
    await page.click('button:has-text("Recover Secret")');

    // Verify error message
    await expect(page.locator('text=Failed to recover secret')).toBeVisible();
  });

  test('should handle invalid share format', async ({ page }) => {
    await page.goto('/recover');

    // Enter invalid share
    await page.fill('textarea', 'invalid-share-data');
    await page.press('textarea', 'Enter');

    // Verify error message
    await expect(page.locator('text=Invalid share format')).toBeVisible();
  });

  test('should handle invalid verification hash', async ({ page }) => {
    // Generate test shares
    const { encrypted } = await encryptionService.encrypt(testSecret);
    const shares = await secretSplittingService.splitSecret(encrypted, 3, 2);

    await page.goto('/recover');

    // Enter valid shares but invalid verification hash
    await page.fill('textarea', shares[0].share);
    await page.press('textarea', 'Enter');
    await page.fill('textarea', shares[1].share);
    await page.press('textarea', 'Enter');

    // Enter invalid verification hash
    await page.fill('input#verificationHash', 'invalid-hash');

    // Click recover button
    await page.click('button:has-text("Recover Secret")');

    // Verify error message
    await expect(page.locator('text=Failed to recover secret')).toBeVisible();
  });
}); 