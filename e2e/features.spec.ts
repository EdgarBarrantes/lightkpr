import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Security keys need a real host name (not an IP address), so these tests use localhost.
const ORIGIN = 'http://localhost:4173';
const GLASS = 'http://breakglass.localhost:4173';
const errors: string[] = [];
const outside: string[] = [];

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  outside.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => {
    const u = r.url();
    if (!/^(https?:\/\/(breakglass\.)?localhost:4173|data:|blob:)/.test(u)) outside.push(u);
  });
});

test.afterEach(() => {
  expect(errors, 'console errors').toEqual([]);
  expect(outside, 'requests to other servers').toEqual([]);
});

/** A software security key with the PRF extension (Chrome's virtual authenticator). */
async function virtualKey(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'usb', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, hasPrf: true, automaticPresenceSimulation: true },
  });
}

async function downloadText(page: Page, click: () => Promise<void>) {
  const [d] = await Promise.all([page.waitForEvent('download'), click()]);
  return { name: d.suggestedFilename(), body: readFileSync((await d.path())!) };
}

test('a template fills the secret and flags what is left to fill in', async ({ page }) => {
  await page.goto(`${ORIGIN}/`);
  await page.getByText('Not sure what to write?').click();
  await page.getByRole('button', { name: 'Access to my password manager' }).click();
  await expect(page.getByLabel('Your secret')).toHaveValue(/Master password: \[password\]/);
  await expect(page.getByText('from the template still to fill in')).toBeVisible();
  // Blanks left: the first press only warns; approval needs its own button and lapses when the text changes.
  await page.getByRole('button', { name: 'Make 3 shares' }).click();
  await expect(page.getByRole('alert')).toContainText('still in your text');
  await page.getByRole('button', { name: 'Make 3 shares' }).click();
  await expect(page.getByRole('heading', { name: 'Your 3 shares are ready' })).toHaveCount(0);
  // Enter in another field must not approve the blanks either.
  await page.getByText('More options').click();
  await page.getByLabel(/^Label/).fill('test label');
  await page.getByLabel(/^Label/).press('Enter');
  await expect(page.getByRole('heading', { name: 'Your 3 shares are ready' })).toHaveCount(0);
  await page.getByLabel('Your secret').press('End');
  await page.getByLabel('Your secret').pressSequentially(' ');
  await expect(page.getByRole('alert')).toHaveCount(0);
  const text = (await page.getByLabel('Your secret').inputValue()).replace(/\[[^\]]+\]/g, 'x');
  await page.getByLabel('Your secret').fill(text);
  await expect(page.getByText('from the template still to fill in')).toHaveCount(0);
});

test('cards carry the maker’s words, and reminders are calendar files without shares', async ({ page }) => {
  await page.goto(`${ORIGIN}/`);
  await page.getByLabel('Your secret').fill('card test');
  await page.getByRole('button', { name: 'Make 3 shares' }).click();
  await page.getByLabel('From (your name)').fill('Ana');
  await page.getByLabel('When to open it').fill('If I cannot be reached for a month');
  await page.getByLabel('List who holds the other shares on each card').check();
  const pdf = await downloadText(page, () => page.getByRole('button', { name: 'Download PDF' }).first().click());
  expect(pdf.name).toBe('lightkpr-share-1-of-3.pdf');
  expect(pdf.body.subarray(0, 5).toString()).toBe('%PDF-');
  const codes = await page.locator('li.ticket code').allTextContents();
  const ics = await downloadText(page, () => page.getByRole('button', { name: 'Add a yearly check to your calendar' }).click());
  const cal = ics.body.toString();
  expect(cal).toContain('RRULE:FREQ=YEARLY');
  for (const c of codes) expect(cal.replace(/\r\n /g, '')).not.toContain(c.slice(6, 30));
});

test('a single share can be checked on its own, with a yearly reminder', async ({ page }) => {
  await page.goto(`${ORIGIN}/`);
  await page.getByLabel('Your secret').fill('check me');
  await page.getByRole('button', { name: 'Make 3 shares' }).click();
  const [code] = await page.locator('li.ticket code').allTextContents();
  await page.goto(`${ORIGIN}/restore`);
  await page.getByLabel('Share code').fill(code);
  await page.getByRole('button', { name: 'Add share' }).click();
  await expect(page.getByText('Just checking your own share?')).toBeVisible();
  const ics = await downloadText(page, () => page.getByRole('button', { name: 'Add a yearly check to my calendar' }).click());
  expect(ics.body.toString()).toContain('Check your LightKPR share');
});

test('a share locked with a security key opens only through the key', async ({ page }) => {
  await page.goto(`${ORIGIN}/`);
  await virtualKey(page);
  await page.getByLabel('Your secret').fill('two friends and my key');
  await page.getByRole('button', { name: 'Make 3 shares' }).click();
  await page.locator('li.ticket').nth(2).getByRole('button', { name: 'Lock this share with a security key' }).click();
  await expect(page.locator('li.ticket').nth(2).getByText('Locked with a security key')).toBeVisible();
  const codes = await page.locator('li.ticket code').allTextContents();
  expect(codes[2].startsWith('LKPRK3-')).toBe(true);
  await expect(page.locator('li.ticket').nth(2).locator('img')).toBeVisible();

  await page.goto(`${ORIGIN}/restore`);
  await page.getByLabel('Share code').fill(`${codes[0]}\n${codes[2]}`);
  await page.getByRole('button', { name: 'Add share' }).click();
  await expect(page.getByText('1 of 2 needed')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Unlock the key-locked share above to open' })).toBeDisabled();
  await page.getByRole('button', { name: 'Unlock share 3 with the security key' }).click();
  await expect(page.getByText('Share 3 is unlocked.')).toBeVisible();
  await page.getByRole('button', { name: 'Open the secret' }).click();
  await expect(page.locator('pre')).toHaveText('two friends and my key');
});

test('a key share from a different key is refused', async ({ page, context }) => {
  await page.goto(`${ORIGIN}/`);
  await virtualKey(page);
  await page.getByLabel('Your secret').fill('x');
  await page.getByRole('button', { name: 'Make 3 shares' }).click();
  await page.locator('li.ticket').nth(0).getByRole('button', { name: 'Lock this share with a security key' }).click();
  await expect(page.locator('li.ticket').nth(0).getByText('Locked with a security key')).toBeVisible();
  const [sealed] = await page.locator('li.ticket code').allTextContents();
  const other = await context.newPage();
  other.on('pageerror', (e) => errors.push(e.message));
  await other.goto(`${ORIGIN}/restore`);
  await virtualKey(other);
  await other.getByLabel('Share code').fill(sealed);
  await other.getByRole('button', { name: 'Add share' }).click();
  await other.getByRole('button', { name: 'Unlock share 1 with the security key' }).click();
  await expect(other.getByRole('alert')).toBeVisible();
  await expect(other.getByText('1 of 2 needed')).toHaveCount(0);
});

test('break glass: kits for a team open with the needed number', async ({ page }) => {
  await page.goto(`${GLASS}/`);
  await expect(page).toHaveTitle(/Break Glass/);
  await page.getByLabel('Team or company').fill('Acme Labs');
  await page.getByLabel('Item 1: name').fill('AWS root');
  await page.getByLabel('Item 1: login, password, recovery codes').fill('root@acme.test / hunter2');
  await page.getByLabel('Holder 1: name').fill('Ana');
  await page.getByLabel('Holder 1: role').fill('CEO');
  await page.getByRole('button', { name: 'Make 3 kits' }).click();
  await expect(page.getByRole('heading', { name: 'Acme Labs: 3 kits ready' })).toBeVisible();
  const kit = await downloadText(page, () => page.getByRole('button', { name: 'Download PDF' }).first().click());
  expect(kit.name).toMatch(/^break-glass-[0-9A-F]{4}-[0-9A-F]{4}-kit-1-of-3-Ana\.pdf$/);
  const proc = await downloadText(page, () => page.getByRole('button', { name: 'Download the procedure for the team' }).click());
  expect(proc.body.toString('latin1')).not.toContain('hunter2');
  const drill = await downloadText(page, () => page.getByRole('button', { name: 'Add the yearly practice run to a calendar' }).click());
  expect(drill.body.toString()).toContain('RRULE:FREQ=YEARLY');
  const codes = await page.locator('li.ticket code').allTextContents();

  await page.goto(`${GLASS}/restore`);
  await page.getByLabel('Share code').fill(`${codes[1]}\n${codes[2]}`);
  await page.getByRole('button', { name: 'Add share' }).click();
  await page.getByRole('button', { name: 'Open the kit' }).click();
  await expect(page.locator('pre')).toContainText('== AWS root ==\nroot@acme.test / hunter2');
});
