// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  MAX_MESSAGE_BYTES,
  PREFIX,
  PassphraseNeeded,
  ShareError,
  createShares,
  extractShareText,
  fromBase64Url,
  mismatch,
  openShares,
  parseShare,
  toBase64Url,
} from '../shares';
import { openLegacyShares, parseLegacyShare, legacyMismatch } from '../legacy';
import fixtures from '../__fixtures__/legacy-v2.json';

const parseAll = (shares: string[]) => Promise.all(shares.map(parseShare));

describe('v3 shares', () => {
  it('any threshold-sized group opens the secret, unicode intact', async () => {
    const msg = 'Seed: abandon ability able… ✓ café 🔑\nline two';
    const shares = await createShares(msg, { total: 4, threshold: 3 });
    expect(shares).toHaveLength(4);
    expect(shares.every((s) => s.startsWith(PREFIX))).toBe(true);
    const parsed = await parseAll(shares);
    expect(parsed.map((p) => p.number)).toEqual([1, 2, 3, 4]);
    expect(parsed.every((p) => p.threshold === 3 && p.total === 4 && !p.hasPassphrase)).toBe(true);
    for (const group of [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3], [0, 1, 2, 3]]) {
      expect(await openShares(group.map((i) => parsed[i]))).toBe(msg);
    }
  });

  it('fewer than threshold shares refuse to open', async () => {
    const parsed = await parseAll(await createShares('x', { total: 3, threshold: 3 }));
    await expect(openShares(parsed.slice(0, 2))).rejects.toThrow('3 shares are needed');
  });

  it('hides the exact length: nearby lengths give equal share sizes', async () => {
    const [a] = await createShares('a'.repeat(10), { total: 2, threshold: 2 });
    const [b] = await createShares('a'.repeat(60), { total: 2, threshold: 2 });
    expect(a.length).toBe(b.length);
  });

  it('accepts up to the limit and rejects beyond it', async () => {
    await expect(createShares('a'.repeat(MAX_MESSAGE_BYTES), { total: 2, threshold: 2 })).resolves.toHaveLength(2);
    await expect(createShares('a'.repeat(MAX_MESSAGE_BYTES + 1), { total: 2, threshold: 2 })).rejects.toThrow(ShareError);
  });

  it('validates counts', async () => {
    await expect(createShares('x', { total: 1, threshold: 1 })).rejects.toThrow(ShareError);
    await expect(createShares('x', { total: 3, threshold: 4 })).rejects.toThrow(ShareError);
    await expect(createShares('x', { total: 21, threshold: 2 })).rejects.toThrow(ShareError);
    await expect(createShares('  ', { total: 3, threshold: 2 })).rejects.toThrow(ShareError);
  });

  it('passphrase: needed, wrong one fails, right one opens', async () => {
    const parsed = await parseAll(await createShares('pw secret', { total: 3, threshold: 2, passphrase: 'correct horse' }));
    expect(parsed[0].hasPassphrase).toBe(true);
    await expect(openShares(parsed.slice(0, 2))).rejects.toBeInstanceOf(PassphraseNeeded);
    await expect(openShares(parsed.slice(0, 2), 'wrong')).rejects.toThrow('passphrase is wrong');
    expect(await openShares(parsed.slice(1), 'correct horse')).toBe('pw secret');
  }, 30_000);

  it('a typo is caught by the checksum', async () => {
    const [s] = await createShares('typo', { total: 2, threshold: 2 });
    const i = 40;
    const typo = s.slice(0, i) + (s[i] === 'A' ? 'B' : 'A') + s.slice(i + 1);
    await expect(parseShare(typo)).rejects.toThrow('checksum');
    await expect(parseShare(s.slice(0, -10))).rejects.toThrow(ShareError);
    await expect(parseShare('hello')).rejects.toThrow('not a LightKPR share');
  });

  it('shares of different secrets, duplicates and altered copies are told apart', async () => {
    const a = await parseAll(await createShares('one', { total: 3, threshold: 2 }));
    const b = await parseAll(await createShares('two', { total: 3, threshold: 2 }));
    expect(mismatch(a[0], a[1])).toBeNull();
    expect(mismatch(a[0], b[1])).toMatch('different secret');
    expect(mismatch(a[0], a[0])).toMatch('already added');
  });

  it('a forged key piece with a valid checksum is detected, and extra shares route around it', async () => {
    const shares = await createShares('robust', { total: 4, threshold: 2 });
    const parsed = await parseAll(shares);
    const evil = { ...parsed[1], keyShare: parsed[1].keyShare.map((b, i) => (i < 32 ? b ^ 0x5a : b)) };
    await expect(openShares([parsed[0], evil])).rejects.toThrow('altered');
    expect(await openShares([parsed[0], evil, parsed[2]])).toBe('robust');
  });

  it('reads shares from links, wrapped text and surrounding words', async () => {
    const [s] = await createShares('link', { total: 2, threshold: 2 });
    expect(extractShareText(`https://lightkpr.com/restore#${s}`)).toBe(s);
    const wrapped = s.match(/.{1,60}/g)!.join('\n  ');
    expect(extractShareText(`Share 1:\n${wrapped}\n`)).toBe(s);
  });

  it('base64url round-trips', () => {
    const bytes = new Uint8Array(300).map((_, i) => (i * 37) & 0xff);
    expect(fromBase64Url(toBase64Url(bytes))).toEqual(bytes);
  });
});

describe('legacy (v2 JSON) shares still open', () => {
  for (const [algorithm, f] of Object.entries(fixtures as Record<string, { shares: string[]; secret: string; fileURLs: string[] }>)) {
    it(algorithm, async () => {
      const parsed = f.shares.map((s) => parseLegacyShare(s)!);
      expect(parsed.every(Boolean)).toBe(true);
      expect(legacyMismatch(parsed[0], parsed[2])).toBeNull();
      const result = await openLegacyShares([parsed[0], parsed[2]]);
      expect(result.message).toBe(f.secret);
      expect(result.fileURLs).toEqual(f.fileURLs);
    });
  }
  it('is not confused with v3', () => {
    expect(parseLegacyShare('LKPR3-abc')).toBeNull();
  });
});
