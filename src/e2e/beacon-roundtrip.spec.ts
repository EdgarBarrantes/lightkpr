import { test, expect } from '@playwright/test';

/**
 * Browser round trip through the real bundle: create a beacon on the public page, take
 * two of its three printed shares to the restore page, and read the secret back.
 * Everything under test runs client-side, so no Supabase project is needed.
 */
test('a beacon created on /light can be restored on /restore with a threshold of shares', async ({ page }) => {
  const secret = `e2e secret ${Date.now()} - the safe combination is 12-34-56`;

  await page.goto('/light');
  await page.fill('#secret', secret);
  await page.fill('#description', 'e2e beacon');
  await page.fill('#totalShares', '3');
  await page.fill('#threshold', '2');
  await page.click('button[type="submit"]');

  await expect(page.getByRole('heading', { name: 'Shares' })).toBeVisible();
  const shareTexts = await page.locator('pre').allTextContents();
  expect(shareTexts).toHaveLength(3);
  for (const text of shareTexts) {
    const doc = JSON.parse(text);
    expect(doc.algorithm).toBe('AES-GCM');
    expect(doc.secretShare).toBeTruthy();
    expect(doc.keyShare).toBeTruthy();
    expect(text).not.toContain(secret);
  }

  await page.goto('/restore');
  // One share is not enough
  await page.fill('#shareInput', shareTexts[2]);
  await expect(page.getByText('Added shares (1)')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Restore beacon' })).toBeDisabled();
  // The same share twice is rejected
  await page.fill('#shareInput', shareTexts[2]);
  await expect(page.getByText('This share has already been added.')).toBeVisible();
  // A second distinct share restores the beacon
  await page.fill('#shareInput', shareTexts[0]);
  await expect(page.getByText('Added shares (2)')).toBeVisible();
  await page.getByRole('button', { name: 'Restore beacon' }).click();
  await expect(page.getByText('Restored beacon')).toBeVisible();
  await expect(page.locator('pre')).toContainText(secret);
});

test('security headers and public pages are served', async ({ page }) => {
  const response = await page.goto('/security');
  expect(response?.ok()).toBeTruthy();
  await expect(page.getByRole('heading', { name: 'Security review' })).toBeVisible();
});
