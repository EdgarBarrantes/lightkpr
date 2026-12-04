import { expect, test, type Page } from '@playwright/test';
import fixtures from '../src/crypto/__fixtures__/legacy-v2.json' with { type: 'json' };

const errors: string[] = [];
const outside: string[] = [];

test.beforeEach(async ({ page, baseURL }) => {
  errors.length = 0;
  outside.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL!) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) outside.push(r.url());
  });
});

test.afterEach(() => {
  expect(errors, 'console errors').toEqual([]);
  expect(outside, 'requests to other servers').toEqual([]);
});

async function makeShares(page: Page, secret: string, opts: { passphrase?: string } = {}) {
  await page.goto('/');
  await page.getByLabel('Your secret').fill(secret);
  if (opts.passphrase) {
    await page.getByText('More options').click();
    await page.getByPlaceholder('Passphrase', { exact: true }).fill(opts.passphrase);
    await page.getByLabel('Repeat the passphrase').fill(opts.passphrase);
  }
  await page.getByRole('button', { name: 'Make 3 shares' }).click();
  await expect(page.getByRole('heading', { name: 'Your 3 shares are ready' })).toBeVisible();
  const codes = await page.locator('li.ticket code').allTextContents();
  expect(codes).toHaveLength(3);
  return codes;
}

async function addShare(page: Page, code: string) {
  await page.getByLabel('Share code').fill(code);
  await page.getByRole('button', { name: 'Add share' }).click();
}

test('make three shares, open with two', async ({ page }) => {
  const secret = 'The safe code is 4 8 15 16 23 42.\nCafé ✓';
  const codes = await makeShares(page, secret);
  await expect(page.locator('li.ticket img')).toHaveCount(3);

  await page.goto('/restore');
  await addShare(page, codes[2]);
  await expect(page.getByText('1 of 2 needed')).toBeVisible();
  await addShare(page, codes[2]);
  await expect(page.getByRole('alert')).toContainText('already added');
  await addShare(page, codes[0]);
  await page.getByRole('button', { name: 'Open the secret' }).click();
  await expect(page.locator('pre')).toHaveText(secret);
});

test('a share in the address (scanned QR link) is picked up and the address cleared', async ({ page }) => {
  const codes = await makeShares(page, 'via link');
  await page.goto(`/restore#${codes[1]}`);
  await expect(page.getByText('1 of 2 needed')).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
});

test('passphrase is asked for and checked', async ({ page }) => {
  const codes = await makeShares(page, 'with a passphrase', { passphrase: 'lighthouse' });
  await page.goto('/restore');
  await page.getByLabel('Share code').fill(`${codes[0]}\n${codes[1]}`);
  await page.getByRole('button', { name: 'Add share' }).click();
  await page.getByLabel('Passphrase').fill('wrong');
  await page.getByRole('button', { name: 'Open the secret' }).click();
  await expect(page.getByRole('alert')).toContainText('passphrase is wrong');
  await page.getByLabel('Passphrase').fill('lighthouse');
  await page.getByRole('button', { name: 'Open the secret' }).click();
  await expect(page.locator('pre')).toHaveText('with a passphrase');
});

test('shares from two different secrets are refused', async ({ page }) => {
  const a = await makeShares(page, 'first');
  const b = await makeShares(page, 'second');
  await page.goto('/restore');
  await addShare(page, a[0]);
  await addShare(page, b[1]);
  await expect(page.getByRole('alert')).toContainText('different secret');
});

test('the PDF downloads', async ({ page }) => {
  await makeShares(page, 'pdf please');
  await page.getByPlaceholder('Name (optional, printed on the PDF)').first().fill('Zoë 李');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download all as one PDF' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('lightkpr-all-3-shares.pdf');
  const path = await file.path();
  const { readFileSync } = await import('node:fs');
  expect(readFileSync(path!).subarray(0, 5).toString()).toBe('%PDF-');
});

for (const [algorithm, f] of Object.entries(fixtures)) {
  test(`older ${algorithm} shares still open`, async ({ page }) => {
    await page.goto('/restore');
    await addShare(page, f.shares[0]);
    await addShare(page, f.shares[1]);
    await page.getByRole('button', { name: 'Open the secret' }).click();
    await expect(page.locator('pre')).toHaveText(f.secret);
  });
}

test('pages render', async ({ page }) => {
  for (const [path, heading] of [
    ['/how-it-works', 'How it works'],
    ['/light', 'Split a secret between people you trust.'],
    ['/nope', 'Nothing here'],
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
  }
});
