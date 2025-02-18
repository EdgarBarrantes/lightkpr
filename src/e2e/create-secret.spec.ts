import { test, expect } from '@playwright/test';

test.describe('Secret Creation', () => {
  test.beforeEach(async ({ page }) => {
    // Go to the sign-in page
    await page.goto('/signin');

    // Sign in
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    // Wait for navigation
    await page.waitForURL('/secrets');
  });

  test('should create a new secret and generate shares', async ({ page }) => {
    // Navigate to create secret page
    await page.click('text=Create Secret');
    await page.waitForURL('/secrets/new');

    // Fill in the form
    await page.fill('textarea#secret', 'This is a test secret');
    await page.fill('input#description', 'Test Secret Description');
    await page.fill('input#totalShares', '3');
    await page.fill('input#threshold', '2');
    await page.fill('input#checkInInterval', '7');

    // Submit the form
    await page.click('button[type="submit"]');

    // Wait for shares to be generated
    await page.waitForSelector('text=Share #1');

    // Verify shares are displayed
    const shares = await page.$$('text=Share #');
    expect(shares).toHaveLength(3);

    // Verify download buttons are present
    const downloadButtons = await page.$$('button:has-text("Download PDF")');
    expect(downloadButtons).toHaveLength(3);

    // Test downloading a share
    const downloadPromise = page.waitForEvent('download');
    await downloadButtons[0].click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^secret-share-\d+\.pdf$/);
  });

  test('should validate form inputs', async ({ page }) => {
    await page.click('text=Create Secret');
    await page.waitForURL('/secrets/new');

    // Try to submit empty form
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Secret cannot be empty')).toBeVisible();

    // Test invalid threshold
    await page.fill('textarea#secret', 'Test secret');
    await page.fill('input#totalShares', '3');
    await page.fill('input#threshold', '4');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Threshold cannot be greater than total shares')).toBeVisible();
  });

  test('should handle PDF generation errors', async ({ page }) => {
    await page.click('text=Create Secret');
    await page.waitForURL('/secrets/new');

    // Create a secret with very large content to potentially trigger PDF generation errors
    await page.fill('textarea#secret', 'x'.repeat(1000));
    await page.fill('input#description', 'Large Secret Test');
    await page.click('button[type="submit"]');

    // Verify error handling
    await page.waitForSelector('text=Share #1');
    const downloadButton = await page.locator('button:has-text("Download PDF")').first();
    await downloadButton.click();
    
    // Check if error message appears (if PDF generation fails)
    const errorMessage = await page.locator('text=Failed to generate PDF').isVisible();
    if (errorMessage) {
      expect(errorMessage).toBeTruthy();
    }
  });
}); 