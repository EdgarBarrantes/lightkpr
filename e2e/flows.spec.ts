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
    const u = r.url();
    if (!u.startsWith(baseURL!) && !u.startsWith('data:') && !u.startsWith('blob:') && !u.startsWith('file:')) outside.push(u);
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
  await expect(page.getByText('Checked: each share was read back')).toBeVisible();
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
  await page.getByRole('button', { name: 'Download all shares as one PDF' }).click();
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
    ['/terms', 'Terms and privacy'],
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    // Let the offline preload (QR decoder) finish: leaving mid-download logs an aborted-fetch error.
    await page.waitForLoadState('networkidle');
  }
});

test('a file: locked file plus two shares give back the same bytes; another file is refused', async ({ page }) => {
  const { readFileSync } = await import('node:fs');
  const original = Buffer.from(Array.from({ length: 300_000 }, (_, i) => (i * 7 + 3) & 0xff));
  await page.goto('/');
  await page.getByRole('radio', { name: 'A file' }).click();
  await page.locator('input#file').setInputFiles({ name: 'keys.bin', mimeType: 'application/octet-stream', buffer: original });
  await page.getByRole('button', { name: 'Make 3 shares' }).click();
  await expect(page.getByRole('heading', { name: 'First, save the locked file' })).toBeVisible();
  const lockedDl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save the locked file' }).click();
  const lockedPath = await (await lockedDl).path();
  expect((await lockedDl).suggestedFilename()).toMatch(/^lightkpr-[0-9A-F]{4}-[0-9A-F]{4}\.lkpr$/);
  const codes = await page.locator('li.ticket code').allTextContents();
  expect(codes[0].length).toBeLessThan(260);

  // An unrelated text secret's shares are a different set: its "file" check does not apply, but a
  // locked file from another file secret is refused by set.
  await page.goto('/');
  await page.getByRole('radio', { name: 'A file' }).click();
  await page.locator('input#file').setInputFiles({ name: 'other.bin', mimeType: 'application/octet-stream', buffer: Buffer.from('other') });
  await page.getByRole('button', { name: 'Make 3 shares' }).click();
  const otherDl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save the locked file' }).click();
  const otherPath = await (await otherDl).path();

  await page.goto('/restore');
  await addShare(page, codes[0]);
  await addShare(page, codes[2]);
  await expect(page.getByRole('button', { name: 'Add the locked file to open' })).toBeDisabled();
  await page.getByLabel('Locked file').setInputFiles({ name: 'other.lkpr', mimeType: 'application/octet-stream', buffer: readFileSync(otherPath!) });
  await expect(page.getByRole('alert')).toContainText('different secret');
  await page.getByLabel('Locked file').setInputFiles({ name: 'mine.lkpr', mimeType: 'application/octet-stream', buffer: readFileSync(lockedPath!) });
  await page.getByRole('button', { name: 'Open the secret' }).click();
  await expect(page.getByText('keys.bin')).toBeVisible();
  const outDl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save the file' }).click();
  const out = await outDl;
  expect(out.suggestedFilename()).toBe('keys.bin');
  expect(readFileSync((await out.path())!).equals(original)).toBe(true);
});

test('works offline once loaded: make shares and a PDF with the network off', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await expect(page.getByText('You are offline').first()).toBeVisible();
  await page.getByLabel('Your secret').fill('made offline');
  await page.getByRole('button', { name: 'Make 3 shares' }).click();
  await expect(page.getByText('Checked: each share was read back')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF' }).first().click();
  expect((await download).suggestedFilename()).toMatch(/^lightkpr-share-1-of-3/);
  await expect(page.getByText('The PDFs are now in your downloads.')).toBeVisible();
  const codes = await page.locator('li.ticket code').allTextContents();
  // Only one share was saved, so leaving asks first.
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('link', { name: 'Open', exact: true }).click();
  await addShare(page, codes[0]);
  await addShare(page, codes[1]);
  await page.getByRole('button', { name: 'Open the secret' }).click();
  await expect(page.locator('pre')).toHaveText('made offline');
  await context.setOffline(false);
});

test('the downloadable copy works from a file, under its own security policy', async ({ page }) => {
  const { resolve } = await import('node:path');
  const { existsSync } = await import('node:fs');
  const file = resolve('dist/lightkpr-offline.html');
  test.skip(!existsSync(file), 'build first');
  await page.goto(`file://${file}`);
  await expect(page.getByText('Downloaded copy of LightKPR')).toBeVisible();
  await page.getByLabel('Your secret').fill('from the file');
  await page.getByText('More options').click();
  await page.getByPlaceholder('Passphrase', { exact: true }).fill('offline pass');
  await page.getByLabel('Repeat the passphrase').fill('offline pass');
  await page.getByRole('button', { name: 'Make 3 shares' }).click();
  await expect(page.getByText('Checked: each share was read back')).toBeVisible();
  await expect(page.locator('li.ticket img')).toHaveCount(3);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF' }).first().click();
  await download;
  const codes = await page.locator('li.ticket code').allTextContents();
  // Only one share was saved, so leaving asks first.
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('link', { name: 'Open', exact: true }).click();
  await addShare(page, codes[1]);
  await addShare(page, codes[2]);
  await page.getByLabel('Passphrase').fill('offline pass');
  await page.getByRole('button', { name: 'Open the secret' }).click();
  await expect(page.locator('pre')).toHaveText('from the file');
});
