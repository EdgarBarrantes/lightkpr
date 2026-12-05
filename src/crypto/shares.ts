/**
 * LightKPR share format, version 3. Everything runs in the browser with Web Crypto and
 * `shamir-secret-sharing` (audited by Cure53 and Zellic).
 *
 *   1. A random 256-bit key K is generated.
 *   2. The message is padded to a size bucket (hides its exact length) and encrypted with
 *      AES-256-GCM under a key derived from K with HKDF-SHA256. With a passphrase, the
 *      derivation also takes Argon2id(passphrase, 64 MiB, 3 passes), so the shares alone are
 *      not enough. (Passphrase shares made up to 2026-12-04 used PBKDF2-SHA256, 600 000 rounds.)
 *   3. Only K is split with Shamir's Secret Sharing: t of n shares rebuild it.
 *   4. Every share carries the header, the IV, the ciphertext, its own piece of K and a
 *      checksum. The header is authenticated by GCM, so a share from another set, a typo or
 *      a forged piece is caught instead of producing a wrong message.
 *
 * File mode (flag bit 1): the file is encrypted under a second key derived from K into a separate
 * .lkpr file, and the shares' ciphertext holds only that file's SHA-256, so the shares stay small.
 *
 * Binary layout, then base64url, prefixed with "LKPR3-":
 *   version(1)=3 | flags(1) | threshold(1) | total(1) | setId(8) | [salt(16) if passphrase]
 *   | number(1) | iv(12) | keyShare(33) | ciphertext(+16 tag) | checksum(4) = SHA-256(previous bytes)[0..4]
 * See docs/FORMAT.md.
 */
import { split, combine } from 'shamir-secret-sharing';
import { argon2id } from 'hash-wasm';

export const PREFIX = 'LKPR3-';
export const VERSION = 3;
export const MIN_SHARES = 2;
export const MAX_SHARES = 20;
export const MAX_MESSAGE_BYTES = 4094;
/** Passphrase stretching of shares made up to 2026-12-04 (no Argon2id flag). */
export const PBKDF2_ROUNDS = 600_000;
/** Argon2id settings (RFC 9106's second recommended option, single lane for the browser). */
export const ARGON2 = { memorySize: 64 * 1024, iterations: 3, parallelism: 1, hashLength: 32 } as const;

const FLAG_PASSPHRASE = 1;
const FLAG_FILE = 2;
const FLAG_ARGON2 = 4;
const KNOWN_FLAGS = FLAG_PASSPHRASE | FLAG_FILE | FLAG_ARGON2;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
const FILE_MAGIC = new TextEncoder().encode('LKPRF');
const FILE_INFO = new TextEncoder().encode('lightkpr v3 file key');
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
  /** How the passphrase is stretched, when there is one. */
  kdf: Kdf | null;
  /** The secret is a file kept apart from the shares (a .lkpr file). */
  isFile: boolean;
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

interface Keys {
  message: CryptoKey;
  file: CryptoKey;
}

interface Keys {
  message: CryptoKey;
  file: CryptoKey;
}

export type Kdf = 'argon2id' | 'pbkdf2';

/** Turns the passphrase into 32 bytes that are slow to guess. Done once per opening. */
async function stretch(passphrase: string, salt: Uint8Array, kdf: Kdf): Promise<Uint8Array> {
  const password = new TextEncoder().encode(passphrase.normalize('NFC'));
  if (kdf === 'argon2id') {
    return argon2id({ password, salt, ...ARGON2, outputType: 'binary' });
  }
  const pwKey = await subtle().importKey('raw', password, 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await subtle().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ROUNDS }, pwKey, 256));
}

/** Both keys come from K (and the stretched passphrase): one locks what is on the shares, one a separate file. */
async function deriveKeys(k: Uint8Array, setId: Uint8Array, stretched: Uint8Array | null): Promise<Keys> {
  const ikm = stretched ? concat(k, stretched) : k;
  const base = await subtle().importKey('raw', ikm, 'HKDF', false, ['deriveKey']);
  if (stretched) ikm.fill(0);
  const derive = (info: Uint8Array) =>
    subtle().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: setId, info }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return { message: await derive(INFO), file: await derive(FILE_INFO) };
}

export interface CreateOptions {
  total: number;
  threshold: number;
  passphrase?: string;
}

function checkCounts(total: number, threshold: number) {
  if (!Number.isInteger(total) || total < MIN_SHARES || total > MAX_SHARES) {
    throw new ShareError(`Choose between ${MIN_SHARES} and ${MAX_SHARES} shares.`);
  }
  if (!Number.isInteger(threshold) || threshold < MIN_SHARES || threshold > total) {
    throw new ShareError(`The number needed must be between ${MIN_SHARES} and ${total}.`);
  }
}

/**
 * Makes K, locks `payload` (padded) on the shares and splits K. `extra` runs with the keys first,
 * for file mode, and returns the bytes to put on the shares instead of `payload`.
 */
async function build(
  payload: Uint8Array | null,
  { total, threshold, passphrase }: CreateOptions,
  file: ((keys: Keys, setId: Uint8Array) => Promise<Uint8Array>) | null
): Promise<string[]> {
  checkCounts(total, threshold);
  const usePassphrase = typeof passphrase === 'string' && passphrase.length > 0;
  const setId = random(SET_ID_LEN);
  const salt = usePassphrase ? random(SALT_LEN) : null;
  const flags = (usePassphrase ? FLAG_PASSPHRASE | FLAG_ARGON2 : 0) | (file ? FLAG_FILE : 0);
  const header = concat(new Uint8Array([VERSION, flags, threshold, total]), setId, salt ?? new Uint8Array(0));

  const k = random(KEY_LEN);
  const stretched = usePassphrase ? await stretch(passphrase!, salt!, 'argon2id') : null;
  const keys = await deriveKeys(k, setId, stretched);
  stretched?.fill(0);
  const onShares = file ? await file(keys, setId) : payload!;
  const iv = random(IV_LEN);
  const ciphertext = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: header }, keys.message, pad(onShares)));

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

/** Encrypts `message` and returns `total` share strings, any `threshold` of which restore it. */
export async function createShares(message: string, options: CreateOptions): Promise<string[]> {
  if (!message.trim()) throw new ShareError('Write the secret first.');
  return build(new TextEncoder().encode(message), options, null);
}

export interface SecretFile {
  name: string;
  type: string;
  data: Uint8Array;
}

/**
 * Encrypts a file into a separate .lkpr file and returns shares that hold only its key (and the
 * locked file's SHA-256, so the right file is recognised). Both are needed to get the file back.
 *
 * .lkpr layout: "LKPRF" | version(1)=3 | setId(8) | iv(12) | AES-256-GCM(file key, aad = the 26
 * bytes before it) of: nameLength(2) | name (UTF-8) | typeLength(1) | type | file bytes.
 */
export async function createFileShares(file: SecretFile, options: CreateOptions): Promise<{ shares: string[]; locked: Uint8Array }> {
  if (file.data.length === 0) throw new ShareError('That file is empty.');
  if (file.data.length > MAX_FILE_BYTES) throw new ShareError(`The file is too large: at most ${MAX_FILE_BYTES / 1024 / 1024} MB.`);
  const enc = new TextEncoder();
  const name = enc.encode(file.name.slice(0, 200));
  const type = enc.encode((file.type || 'application/octet-stream').slice(0, 100));
  let locked = new Uint8Array(0);
  const shares = await build(null, options, async (keys, setId) => {
    const iv = random(IV_LEN);
    const head = concat(FILE_MAGIC, new Uint8Array([VERSION]), setId, iv);
    const plain = concat(new Uint8Array([name.length >> 8, name.length & 0xff]), name, new Uint8Array([type.length]), type, file.data);
    const sealed = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: head.slice(0, -IV_LEN) }, keys.file, plain));
    plain.fill(0);
    locked = concat(head, sealed);
    return sha256(locked);
  });
  return { shares, locked };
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

  if (body[1] & ~KNOWN_FLAGS) throw new ShareError('This share was made by a newer version of LightKPR than this page.');
  const hasPassphrase = (body[1] & FLAG_PASSPHRASE) !== 0;
  if (!hasPassphrase && body[1] & FLAG_ARGON2) throw new ShareError('This share is malformed.');
  const kdf: Kdf | null = hasPassphrase ? (body[1] & FLAG_ARGON2 ? 'argon2id' : 'pbkdf2') : null;
  const isFile = (body[1] & FLAG_FILE) !== 0;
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
    kdf,
    isFile,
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

export type Unlocked =
  | { kind: 'text'; message: string }
  | { kind: 'file'; digest: Uint8Array; fileKey: CryptoKey; setId: Uint8Array };

async function tryOpen(shares: ParsedShare[], stretched: Uint8Array | null): Promise<Unlocked | null> {
  const first = shares[0];
  try {
    const k = await combine(shares.map((s) => s.keyShare));
    const setId = fromHex(first.setId);
    const keys = await deriveKeys(k, setId, stretched ? stretched.slice() : null);
    k.fill(0);
    const plain = unpad(
      new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: first.iv, additionalData: first.header }, keys.message, first.ciphertext))
    );
    if (first.isFile) {
      if (plain.length !== 32) return null;
      return { kind: 'file', digest: plain, fileKey: keys.file, setId };
    }
    return { kind: 'text', message: new TextDecoder().decode(plain) };
  } catch {
    return null;
  }
}

function fromHex(h: string): Uint8Array {
  return new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)));
}

/**
 * Unlocks shares of one set (check them with `mismatch` first). If the whole group fails, groups
 * of exactly `threshold` are tried, so one bad share among extras does not block the others.
 */
export async function unlock(shares: ParsedShare[], passphrase?: string): Promise<Unlocked> {
  const stretched = await stretchFor(shares, passphrase);
  try {
    return await unlockWith(shares, stretched);
  } finally {
    stretched?.fill(0);
  }
}

async function stretchFor(shares: ParsedShare[], passphrase?: string): Promise<Uint8Array | null> {
  if (shares.length === 0) throw new ShareError('Add the shares first.');
  const { threshold, hasPassphrase, salt, kdf } = shares[0];
  if (shares.length < threshold) {
    throw new ShareError(`${threshold} shares are needed; ${shares.length} added so far.`);
  }
  if (!hasPassphrase) return null;
  if (!passphrase) throw new PassphraseNeeded();
  return stretch(passphrase, salt!, kdf!);
}

async function unlockWith(shares: ParsedShare[], stretched: Uint8Array | null): Promise<Unlocked> {
  const { threshold, hasPassphrase } = shares[0];
  const all = await tryOpen(shares, stretched);
  if (all !== null) return all;
  if (shares.length > threshold) {
    let tries = 0;
    for (const group of combinations(shares, threshold)) {
      if (++tries > 500) break;
      const result = await tryOpen(group, stretched);
      if (result !== null) return result;
    }
  }
  throw new ShareError(
    hasPassphrase
      ? 'The secret did not open. The passphrase is wrong, or one of the shares was altered.'
      : 'The secret did not open: one of the shares was altered. Try with other shares if you have them.'
  );
}

/** Opens a text secret. */
export async function openShares(shares: ParsedShare[], passphrase?: string): Promise<string> {
  const result = await unlock(shares, passphrase);
  if (result.kind !== 'text') throw new ShareError('These shares lock a file. Add the .lkpr file to open it.');
  return result.message;
}

/** Decrypts the .lkpr file that belongs to unlocked file shares. */
export async function openFile(unlocked: Extract<Unlocked, { kind: 'file' }>, locked: Uint8Array): Promise<SecretFile> {
  const digest = await sha256(locked);
  if (!digest.every((b, i) => b === unlocked.digest[i])) {
    throw new ShareError('This is not the file these shares belong to (or it was changed or damaged).');
  }
  const head = locked.slice(0, FILE_MAGIC.length + 1 + SET_ID_LEN);
  const iv = locked.slice(head.length, head.length + IV_LEN);
  let plain: Uint8Array;
  try {
    plain = new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv, additionalData: head }, unlocked.fileKey, locked.slice(head.length + IV_LEN)));
  } catch {
    throw new ShareError('The file matches these shares but did not decrypt. It may have been made by a different program.');
  }
  const dec = new TextDecoder();
  const nameLen = (plain[0] << 8) | plain[1];
  let o = 2;
  const name = dec.decode(plain.slice(o, (o += nameLen)));
  const typeLen = plain[o++];
  const type = dec.decode(plain.slice(o, (o += typeLen)));
  return { name, type, data: plain.slice(o) };
}

/** Checks a locked file without the shares: is it a LightKPR file, and of which set? */
export function lockedFileSetId(locked: Uint8Array): string | null {
  const magicOk = FILE_MAGIC.every((b, i) => locked[i] === b) && locked[FILE_MAGIC.length] === VERSION;
  if (!magicOk || locked.length < FILE_MAGIC.length + 1 + SET_ID_LEN + IV_LEN + TAG_LEN) return null;
  return hex(locked.slice(FILE_MAGIC.length + 1, FILE_MAGIC.length + 1 + SET_ID_LEN));
}

/**
 * Re-reads every share from its text, the way a holder would bring it, and opens the secret with
 * groups of exactly `threshold` shares so that every share takes part at least once. Returns the
 * number of groups that opened; throws when anything does not.
 */
export async function checkShares(texts: string[], passphrase: string | undefined, locked?: Uint8Array): Promise<number> {
  const parsed = await Promise.all(texts.map(parseShare));
  for (const p of parsed.slice(1)) {
    const problem = mismatch(parsed[0], p);
    if (problem) throw new ShareError(problem);
  }
  const t = parsed[0].threshold;
  const groups: ParsedShare[][] = [];
  for (let start = 0; start < parsed.length; start += t) {
    groups.push(Array.from({ length: t }, (_, j) => parsed[(start + j) % parsed.length]));
  }
  let fileOpened = false;
  // The slow passphrase step runs once; every group then reuses its result.
  const stretched = await stretchFor(groups[0], passphrase);
  try {
  for (const group of groups) {
    const result = await unlockWith(group, stretched);
    if (result.kind === 'file') {
      if (!locked) throw new ShareError('These shares lock a file, but no file was given.');
      // Decrypting once proves the file; for the other groups the matching digest is enough.
      if (!fileOpened) (await openFile(result, locked)).data.fill(0);
      else if (!(await sha256(locked)).every((b, i) => b === result.digest[i])) throw new ShareError('A group of shares points to a different file.');
      fileOpened = true;
    }
  }
  } finally {
    stretched?.fill(0);
  }
  return groups.length;
}

/** Prefix of a share locked with a security key (crypto/keyshare.ts). */
export const KEY_PREFIX = 'LKPRK3-';

/** Every code with `prefix` in a pasted block of text; a code ends where the next one starts. */
export function extractCodes(input: string, prefix: string): string[] {
  const compact = input.replace(/\s+/g, '');
  return compact
    .split(/(?=LKPRK3-|LKPR3-)/)
    .filter((part) => part.startsWith(prefix))
    .map((part) => /^[A-Za-z0-9_-]+/.exec(part.slice(prefix.length))?.[0])
    .filter((body): body is string => !!body)
    .map((body) => prefix + body);
}

/** Every share code in a pasted block of text (people may paste several at once). */
export const extractAllShareTexts = (input: string) => extractCodes(input, PREFIX);
