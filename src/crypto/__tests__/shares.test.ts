// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  MAX_MESSAGE_BYTES,
  PREFIX,
  PassphraseNeeded,
  ShareError,
  checkShares,
  createFileShares,
  createShares,
  lockedFileSetId,
  openFile,
  unlock,
  extractShareText,
  fromBase64Url,
  mismatch,
  openShares,
  parseShare,
  toBase64Url,
} from '../shares';
import { openLegacyShares, parseLegacyShare, legacyMismatch } from '../legacy';
import fixtures from '../__fixtures__/legacy-v2.json';
import pbkdf2Fixtures from '../__fixtures__/v3-pbkdf2.json';
import { argon2id } from 'hash-wasm';
import { ARGON2 } from '../shares';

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

describe('file mode', () => {
  const data = new Uint8Array(70_000).map((_, i) => (i * 31 + 7) & 0xff);
  const file = { name: 'wallet backup ✓.json', type: 'application/json', data };

  it('locks a file apart from small shares; the shares and the file together give it back', async () => {
    const { shares, locked } = await createFileShares(file, { total: 3, threshold: 2 });
    expect(shares[0].length).toBeLessThan(260);
    const parsed = await parseAll(shares);
    expect(parsed[0].isFile).toBe(true);
    expect(lockedFileSetId(locked)).toBe(parsed[0].setId);
    const unlocked = await unlock([parsed[2], parsed[0]]);
    expect(unlocked.kind).toBe('file');
    if (unlocked.kind !== 'file') return;
    const out = await openFile(unlocked, locked);
    expect(out.name).toBe(file.name);
    expect(out.type).toBe(file.type);
    expect(out.data).toEqual(data);
    await expect(openShares(parsed.slice(0, 2))).rejects.toThrow('.lkpr file');
  });

  it('refuses another file, or a changed one', async () => {
    const a = await createFileShares(file, { total: 2, threshold: 2 });
    const b = await createFileShares(file, { total: 2, threshold: 2 });
    const unlocked = await unlock(await parseAll(a.shares));
    if (unlocked.kind !== 'file') throw new Error('expected file');
    await expect(openFile(unlocked, b.locked)).rejects.toThrow('not the file');
    const changed = a.locked.slice();
    changed[changed.length - 1] ^= 1;
    await expect(openFile(unlocked, changed)).rejects.toThrow('not the file');
    expect(lockedFileSetId(new TextEncoder().encode('hello world, not a file at all'))).toBeNull();
  });

  it('works with a passphrase', async () => {
    const { shares, locked } = await createFileShares(file, { total: 2, threshold: 2, passphrase: 'pw' });
    expect(await checkShares(shares, 'pw', locked)).toBe(1);
    await expect(checkShares(shares, 'nope', locked)).rejects.toThrow('passphrase is wrong');
  }, 30_000);

  it('refuses empty files', async () => {
    await expect(createFileShares({ ...file, data: new Uint8Array(0) }, { total: 2, threshold: 2 })).rejects.toThrow('empty');
  });
});

describe('checking shares right after making them', () => {
  it('opens with groups that cover every share', async () => {
    const shares = await createShares('check me', { total: 5, threshold: 2 });
    expect(await checkShares(shares, undefined)).toBe(3);
    const links = shares.map((s) => `https://lightkpr.com/restore#${s}`);
    expect(await checkShares(links, undefined)).toBe(3);
  });

  it('fails when a share does not belong', async () => {
    const shares = await createShares('check me', { total: 3, threshold: 2 });
    const [other] = await createShares('other', { total: 3, threshold: 2 });
    await expect(checkShares([...shares.slice(0, 2), other], undefined)).rejects.toThrow('different secret');
  });

  it('unknown flags from a newer version are refused clearly', async () => {
    const [s] = await createShares('x', { total: 2, threshold: 2 });
    const bytes = fromBase64Url(s.slice(PREFIX.length));
    bytes[1] |= 0x80;
    const { createHash } = await import('node:crypto');
    const body = bytes.slice(0, -4);
    bytes.set(createHash('sha256').update(body).digest().subarray(0, 4), bytes.length - 4);
    await expect(parseShare(PREFIX + toBase64Url(bytes))).rejects.toThrow('newer version');
  });
});

describe('passphrase stretching', () => {
  it('Argon2id gives the same bytes as Node’s own implementation', async () => {
    const crypto = await import('node:crypto');
    const argon2Sync = (crypto as unknown as { argon2Sync?: (a: string, p: object) => Buffer }).argon2Sync;
    if (!argon2Sync) return; // Node < 24.7
    const password = new TextEncoder().encode('correct horse ✓');
    const salt = new Uint8Array(16).map((_, i) => i * 11);
    const ours = await argon2id({ password, salt, ...ARGON2, outputType: 'binary' });
    const node = argon2Sync('argon2id', {
      message: password,
      nonce: salt,
      parallelism: ARGON2.parallelism,
      tagLength: ARGON2.hashLength,
      memory: ARGON2.memorySize,
      passes: ARGON2.iterations,
    });
    expect(Buffer.from(ours).toString('hex')).toBe(node.toString('hex'));
  }, 30_000);

  it('new passphrase shares use Argon2id', async () => {
    const [s] = await createShares('x', { total: 2, threshold: 2, passphrase: 'p' });
    expect((await parseShare(s)).kdf).toBe('argon2id');
    const [plain] = await createShares('x', { total: 2, threshold: 2 });
    expect((await parseShare(plain)).kdf).toBeNull();
  }, 30_000);

  it('passphrase shares made with PBKDF2 (before Argon2id) still open', async () => {
    const f = pbkdf2Fixtures;
    const text = await parseAll(f.text.shares);
    expect(text[0].kdf).toBe('pbkdf2');
    expect(await openShares([text[2], text[0]], f.passphrase)).toBe(f.text.secret);
    await expect(openShares(text.slice(0, 2), 'wrong')).rejects.toThrow('passphrase is wrong');
    const file = await parseAll(f.file.shares);
    const unlocked = await unlock(file, f.passphrase);
    if (unlocked.kind !== 'file') throw new Error('expected file');
    const out = await openFile(unlocked, fromBase64Url(f.file.locked));
    expect(out.name).toBe(f.file.name);
    expect(new TextDecoder().decode(out.data)).toBe(f.file.content);
  }, 30_000);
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
