/**
 * LightKPR share format, version 3. Everything runs in the browser with Web Crypto and
 * `shamir-secret-sharing` (audited by Cure53 and Zellic).
 *
 *   1. A random 256-bit key K is generated.
 *   2. The message is padded to a size bucket (hides its exact length) and encrypted with
 *      AES-256-GCM under a key derived from K with HKDF-SHA256. With a passphrase, the
 *      derivation also takes PBKDF2-SHA256(passphrase, 600 000 rounds), so the shares alone
 *      are not enough.
 *   3. Only K is split with Shamir's Secret Sharing: t of n shares rebuild it.
 *   4. Every share carries the header, the IV, the ciphertext, its own piece of K and a
 *      checksum. The header is authenticated by GCM, so a share from another set, a typo or
 *      a forged piece is caught instead of producing a wrong message.
 *
 * Binary layout, then base64url, prefixed with "LKPR3-":
 *   version(1)=3 | flags(1) | threshold(1) | total(1) | setId(8) | [salt(16) if passphrase]
 *   | number(1) | iv(12) | keyShare(33) | ciphertext(+16 tag) | checksum(4) = SHA-256(previous bytes)[0..4]
 * See docs/FORMAT.md.
 */
import { split, combine } from 'shamir-secret-sharing';

export const PREFIX = 'LKPR3-';
export const VERSION = 3;
export const MIN_SHARES = 2;
export const MAX_SHARES = 20;
export const MAX_MESSAGE_BYTES = 4094;
export const PBKDF2_ROUNDS = 600_000;

const FLAG_PASSPHRASE = 1;
const SET_ID_LEN = 8;
const SALT_LEN = 16;
const IV_LEN = 12;
const KEY_LEN = 32;
const KEY_SHARE_LEN = KEY_LEN + 1;
const CHECKSUM_LEN = 4;
const TAG_LEN = 16;
const BUCKETS = [64, 128, 256, 512, 1024, 2048, 4096];
const INFO = new TextEncoder().encode('lightkpr v3 message key');

export interface ParsedShare {
  version: 3;
  threshold: number;
  total: number;
  hasPassphrase: boolean;
  /** Hex of the set id: equal for every share of one secret. */
  setId: string;
  /** 1-based number of this share, as printed on it. */
  number: number;
  header: Uint8Array;
  salt: Uint8Array | null;
  iv: Uint8Array;
  keyShare: Uint8Array;
  ciphertext: Uint8Array;
  /** The normalized share text. */
  text: string;
}

export class ShareError extends Error {}

const subtle = () => {
  const s = globalThis.crypto?.subtle;
  if (!s) throw new ShareError('This browser cannot do the encryption LightKPR needs (Web Crypto is missing).');
  return s;
};
const random = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

async function sha256(data: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await subtle().digest('SHA-256', data));
}

/** UTF-8 byte length of a message, for the length limit shown while typing. */
export const messageBytes = (message: string) => new TextEncoder().encode(message).length;

function pad(message: Uint8Array): Uint8Array {
  const need = message.length + 2;
  const size = BUCKETS.find((b) => b >= need);
  if (!size) throw new ShareError(`The message is too long: at most ${MAX_MESSAGE_BYTES} bytes.`);
  const out = new Uint8Array(size);
  out[0] = message.length >> 8;
  out[1] = message.length & 0xff;
  out.set(message, 2);
  return out;
}

function unpad(padded: Uint8Array): Uint8Array {
  const len = (padded[0] << 8) | padded[1];
  if (len + 2 > padded.length) throw new ShareError('The shares combined, but the message inside is malformed.');
  return padded.slice(2, 2 + len);
}

async function messageKey(k: Uint8Array, setId: Uint8Array, passphrase: string | null, salt: Uint8Array | null): Promise<CryptoKey> {
  let ikm = k;
  if (passphrase !== null && salt) {
    const pwKey = await subtle().importKey('raw', new TextEncoder().encode(passphrase.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
    const stretched = new Uint8Array(
      await subtle().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ROUNDS }, pwKey, 256)
    );
    ikm = concat(k, stretched);
  }
  const base = await subtle().importKey('raw', ikm, 'HKDF', false, ['deriveKey']);
  return subtle().deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: setId, info: INFO },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export interface CreateOptions {
  total: number;
  threshold: number;
  passphrase?: string;
}

/** Encrypts `message` and returns `total` share strings, any `threshold` of which restore it. */
export async function createShares(message: string, { total, threshold, passphrase }: CreateOptions): Promise<string[]> {
  if (!message.trim()) throw new ShareError('Write the secret first.');
  if (!Number.isInteger(total) || total < MIN_SHARES || total > MAX_SHARES) {
    throw new ShareError(`Choose between ${MIN_SHARES} and ${MAX_SHARES} shares.`);
  }
  if (!Number.isInteger(threshold) || threshold < MIN_SHARES || threshold > total) {
    throw new ShareError(`The number needed must be between ${MIN_SHARES} and ${total}.`);
  }
  const usePassphrase = typeof passphrase === 'string' && passphrase.length > 0;

  const setId = random(SET_ID_LEN);
  const salt = usePassphrase ? random(SALT_LEN) : null;
  const header = concat(
    new Uint8Array([VERSION, usePassphrase ? FLAG_PASSPHRASE : 0, threshold, total]),
    setId,
    salt ?? new Uint8Array(0)
  );

  const k = random(KEY_LEN);
  const key = await messageKey(k, setId, usePassphrase ? passphrase! : null, salt);
  const iv = random(IV_LEN);
  const plain = pad(new TextEncoder().encode(message));
  const ciphertext = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: header }, key, plain));

  const pieces = await split(k, total, threshold);
  k.fill(0);

  return Promise.all(
    pieces.map(async (piece, i) => {
      const body = concat(header, new Uint8Array([i + 1]), iv, piece, ciphertext);
      const checksum = (await sha256(body)).slice(0, CHECKSUM_LEN);
      return PREFIX + toBase64Url(concat(body, checksum));
    })
  );
}

/** Pulls the share out of whatever was pasted or scanned: bare text, a restore link, wrapped lines. */
export function extractShareText(input: string): string | null {
  const compact = input.replace(/\s+/g, '');
  const at = compact.indexOf(PREFIX);
  if (at < 0) return null;
  const m = /^[A-Za-z0-9_-]+/.exec(compact.slice(at + PREFIX.length));
  return m ? PREFIX + m[0] : null;
}

/** Parses and checks one v3 share. Throws ShareError with a message meant for people. */
export async function parseShare(input: string): Promise<ParsedShare> {
  const text = extractShareText(input);
  if (!text) throw new ShareError('This is not a LightKPR share. A share starts with LKPR3-.');
  let bytes: Uint8Array;
  try {
    bytes = fromBase64Url(text.slice(PREFIX.length));
  } catch {
    throw new ShareError('This share has characters that do not belong in it. Check for a typo.');
  }
  const minLen = 4 + SET_ID_LEN + 1 + IV_LEN + KEY_SHARE_LEN + TAG_LEN + CHECKSUM_LEN;
  if (bytes.length < minLen) throw new ShareError('This share is incomplete: part of it is missing.');

  const body = bytes.slice(0, -CHECKSUM_LEN);
  const expected = (await sha256(body)).slice(0, CHECKSUM_LEN);
  const actual = bytes.slice(-CHECKSUM_LEN);
  if (!expected.every((b, i) => b === actual[i])) {
    throw new ShareError('This share is damaged or has a typo: its checksum does not match.');
  }
  if (body[0] !== VERSION) throw new ShareError(`This share uses format version ${body[0]}, which this page does not know.`);

  const hasPassphrase = (body[1] & FLAG_PASSPHRASE) !== 0;
  const threshold = body[2];
  const total = body[3];
  let o = 4;
  const setId = body.slice(o, (o += SET_ID_LEN));
  const salt = hasPassphrase ? body.slice(o, (o += SALT_LEN)) : null;
  const header = body.slice(0, o);
  const number = body[o++];
  const iv = body.slice(o, (o += IV_LEN));
  const keyShare = body.slice(o, (o += KEY_SHARE_LEN));
  const ciphertext = body.slice(o);
  if (ciphertext.length < TAG_LEN || threshold < MIN_SHARES || threshold > total || number < 1 || number > total) {
    throw new ShareError('This share is malformed.');
  }
  return {
    version: 3,
    threshold,
    total,
    hasPassphrase,
    setId: hex(setId),
    number,
    header,
    salt,
    iv,
    keyShare,
    ciphertext,
    text,
  };
}

/** Why two shares cannot be combined, or null when they belong together. */
export function mismatch(a: ParsedShare, b: ParsedShare): string | null {
  if (a.setId !== b.setId) return 'This share belongs to a different secret than the ones already added.';
  if (a.number === b.number || a.keyShare[KEY_SHARE_LEN - 1] === b.keyShare[KEY_SHARE_LEN - 1]) {
    return `Share ${b.number} is already added.`;
  }
  const same = (x: Uint8Array, y: Uint8Array) => x.length === y.length && x.every((v, i) => v === y[i]);
  if (!same(a.header, b.header) || !same(a.iv, b.iv) || !same(a.ciphertext, b.ciphertext)) {
    return 'This share claims to belong to the same secret but its contents differ. One of them was altered.';
  }
  return null;
}

export class PassphraseNeeded extends ShareError {
  constructor() {
    super('These shares are protected by a passphrase. Enter it to open the secret.');
  }
}

function* combinations<T>(items: T[], size: number, start = 0, acc: T[] = []): Generator<T[]> {
  if (acc.length === size) {
    yield acc;
    return;
  }
  for (let i = start; i <= items.length - (size - acc.length); i++) yield* combinations(items, size, i + 1, [...acc, items[i]]);
}

async function tryOpen(shares: ParsedShare[], passphrase: string | null): Promise<string | null> {
  const first = shares[0];
  try {
    const k = await combine(shares.map((s) => s.keyShare));
    const key = await messageKey(k, fromHex(first.setId), passphrase, first.salt);
    k.fill(0);
    const plain = new Uint8Array(
      await subtle().decrypt({ name: 'AES-GCM', iv: first.iv, additionalData: first.header }, key, first.ciphertext)
    );
    return new TextDecoder().decode(unpad(plain));
  } catch {
    return null;
  }
}

function fromHex(h: string): Uint8Array {
  return new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)));
}

/**
 * Opens the secret from shares of one set (check them with `mismatch` first). If the whole
 * group fails, groups of exactly `threshold` are tried, so one bad share among extras does not
 * block the others.
 */
export async function openShares(shares: ParsedShare[], passphrase?: string): Promise<string> {
  if (shares.length === 0) throw new ShareError('Add the shares first.');
  const { threshold, hasPassphrase } = shares[0];
  if (shares.length < threshold) {
    throw new ShareError(`${threshold} shares are needed; ${shares.length} added so far.`);
  }
  if (hasPassphrase && !passphrase) throw new PassphraseNeeded();
  const pw = hasPassphrase ? passphrase! : null;

  const all = await tryOpen(shares, pw);
  if (all !== null) return all;
  if (shares.length > threshold) {
    let tries = 0;
    for (const group of combinations(shares, threshold)) {
      if (++tries > 500) break;
      const result = await tryOpen(group, pw);
      if (result !== null) return result;
    }
  }
  throw new ShareError(
    hasPassphrase
      ? 'The secret did not open. The passphrase is wrong, or one of the shares was altered.'
      : 'The secret did not open: one of the shares was altered. Try with other shares if you have them.'
  );
}

/** Every share code in a pasted block of text (people may paste several at once). */
export function extractAllShareTexts(input: string): string[] {
  const compact = input.replace(/\s+/g, '');
  return compact
    .split(PREFIX)
    .slice(1)
    .map((part) => /^[A-Za-z0-9_-]+/.exec(part)?.[0])
    .filter((body): body is string => !!body)
    .map((body) => PREFIX + body);
}
