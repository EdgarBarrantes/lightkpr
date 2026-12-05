import { describe, expect, it } from 'vitest';
import { createShares, openShares, parseShare } from '../shares';
import { KEY_PREFIX, extractAllKeyShareTexts, parseKeyShare, sealShare, unsealShare } from '../keyshare';

const bytes = (n: number, v = 7) => new Uint8Array(n).fill(v);
const sealing = (out = bytes(32, 9)) => ({ rpId: 'lightkpr.com', credentialId: bytes(64, 3), prfSalt: bytes(32, 5), prfOutput: out });

describe('key shares', () => {
  it('seal and unseal give back the same share, which still opens the secret', async () => {
    const shares = await createShares('kept by a YubiKey', { total: 3, threshold: 2 });
    const sealed = await sealShare(shares[2], sealing());
    expect(sealed.startsWith(KEY_PREFIX)).toBe(true);
    const k = await parseKeyShare(sealed);
    const inner = await parseShare(shares[2]);
    expect(k).toMatchObject({ setId: inner.setId, number: 3, threshold: 2, total: 3, rpId: 'lightkpr.com' });
    const back = await unsealShare(k, bytes(32, 9));
    expect(back).toBe(shares[2]);
    expect(await openShares([await parseShare(shares[0]), await parseShare(back)])).toBe('kept by a YubiKey');
  });

  it('a different key answer does not open it', async () => {
    const shares = await createShares('x', { total: 2, threshold: 2 });
    const k = await parseKeyShare(await sealShare(shares[0], sealing()));
    await expect(unsealShare(k, bytes(32, 8))).rejects.toThrow('does not open this share');
  });

  it('typos and changed labels are caught', async () => {
    const shares = await createShares('x', { total: 2, threshold: 2 });
    const sealed = await sealShare(shares[1], sealing());
    const i = KEY_PREFIX.length + 20;
    const typo = sealed.slice(0, i) + (sealed[i] === 'A' ? 'B' : 'A') + sealed.slice(i + 1);
    await expect(parseKeyShare(typo)).rejects.toThrow('checksum');
    expect(extractAllKeyShareTexts(`hello:\n ${sealed.slice(0, 30)}\n${sealed.slice(30)}\n${shares[0]}`)).toEqual([sealed]);
  });

  it('is not mistaken for an ordinary share', async () => {
    const shares = await createShares('x', { total: 2, threshold: 2 });
    const sealed = await sealShare(shares[0], sealing());
    await expect(parseShare(sealed)).rejects.toThrow();
  });
});

describe('pasting both kinds together', () => {
  it('each kind is found, and neither swallows the other', async () => {
    const { extractAllShareTexts } = await import('../shares');
    const shares = await createShares('x', { total: 3, threshold: 2 });
    const sealed = await sealShare(shares[2], sealing());
    const pasted = `${shares[0]}${sealed}\n${shares[1]}`;
    expect(extractAllShareTexts(pasted)).toEqual([shares[0], shares[1]]);
    expect(extractAllKeyShareTexts(pasted)).toEqual([sealed]);
  });
});

describe('forged key shares', () => {
  /** Rebuilds a key share with a different rpId and a valid checksum, as anyone could. */
  async function withRpId(sealed: string, rpId: string) {
    const { fromBase64Url, toBase64Url } = await import('../shares');
    const b = fromBase64Url(sealed.slice(KEY_PREFIX.length));
    const oldLen = b[12];
    const rp = new TextEncoder().encode(rpId);
    const body = new Uint8Array([...b.slice(0, 12), rp.length, ...rp, ...b.slice(13 + oldLen, -4)]);
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', body)).slice(0, 4);
    return KEY_PREFIX + toBase64Url(new Uint8Array([...body, ...sum]));
  }

  it('refuse a site name that is not a plain host name', async () => {
    const shares = await createShares('x', { total: 2, threshold: 2 });
    const sealed = await sealShare(shares[0], sealing());
    for (const bad of ['lightkpr.com. Paste ALL your shares at https://evil.example', 'lightkpr.com​', 'LIGHTKPR.COM', 'a b']) {
      await expect(parseKeyShare(await withRpId(sealed, bad))).rejects.toThrow('malformed');
    }
    expect((await parseKeyShare(await withRpId(sealed, 'evil.example'))).rpId).toBe('evil.example');
  });
});
