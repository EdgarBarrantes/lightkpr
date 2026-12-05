/**
 * Key shares: an ordinary v3 share, encrypted so that it opens only with one security key
 * (a YubiKey or similar). The key takes the place of a person: "any 2 of Mum, Alex and my YubiKey".
 *
 * The encryption key comes from the WebAuthn PRF extension (CTAP2 hmac-secret): the security key
 * computes HMAC(its own secret for this credential, salt). That secret never leaves the key, so the
 * share opens only with that physical key, and its PIN (user verification is always required, which
 * also keeps the output the same every time: hmac-secret gives different outputs with and without it).
 *
 * Binary layout, then base64url, prefixed with "LKPRK3-":
 *   version(1)=3 | setId(8) | number(1) | threshold(1) | total(1) | rpIdLength(1) | rpId (ASCII)
 *   | credentialIdLength(2) | credentialId | prfSalt(32) | iv(12)
 *   | AES-256-GCM(key, aad = every byte before iv) of the inner share's bytes (+16 tag)
 *   | checksum(4) = SHA-256(previous bytes)[0..4]
 * key = HKDF-SHA256(PRF output, salt = setId, info = "lightkpr v3 security key").
 * See docs/FORMAT.md.
 */
import { KEY_PREFIX, MAX_SHARES, MIN_SHARES, PREFIX, ShareError, VERSION, extractCodes, fromBase64Url, parseShare, toBase64Url } from './shares';

export { KEY_PREFIX };
const INFO = new TextEncoder().encode('lightkpr v3 security key');
const SET_ID_LEN = 8;
const SALT_LEN = 32;
const IV_LEN = 12;
const TAG_LEN = 16;
const CHECKSUM_LEN = 4;
/** A plain lowercase host name: anything else in a share is refused, so it can never be shown as text. */
const HOSTNAME = /^(?=.{1,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/;

export interface KeyShare {
  setId: string;
  number: number;
  threshold: number;
  total: number;
  /** The site the security key was registered with (lightkpr.com in production). */
  rpId: string;
  credentialId: Uint8Array;
  prfSalt: Uint8Array;
  head: Uint8Array;
  iv: Uint8Array;
  ciphertext: Uint8Array;
  text: string;
}

const subtle = () => globalThis.crypto.subtle;
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (h: string) => new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)));

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

async function checksum(body: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await subtle().digest('SHA-256', body)).slice(0, CHECKSUM_LEN);
}

async function aesKey(prfOutput: Uint8Array, setId: Uint8Array): Promise<CryptoKey> {
  const base = await subtle().importKey('raw', prfOutput, 'HKDF', false, ['deriveKey']);
  return subtle().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: setId, info: INFO }, base, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
}

export interface Sealing {
  rpId: string;
  credentialId: Uint8Array;
  prfSalt: Uint8Array;
  /** The 32 bytes the security key returned for prfSalt. */
  prfOutput: Uint8Array;
}

/** Encrypts a v3 share so that only the security key behind `sealing` can open it. */
export async function sealShare(shareText: string, sealing: Sealing): Promise<string> {
  const share = await parseShare(shareText);
  const rp = new TextEncoder().encode(sealing.rpId);
  if (!HOSTNAME.test(sealing.rpId)) throw new ShareError('Unusable site name for a security key.');
  if (sealing.credentialId.length === 0 || sealing.credentialId.length > 1023) throw new ShareError('The security key gave an unusable credential.');
  if (sealing.prfSalt.length !== SALT_LEN || sealing.prfOutput.length !== 32) throw new ShareError('The security key gave an unusable answer.');
  const setId = unhex(share.setId);
  const head = concat(
    new Uint8Array([VERSION]),
    setId,
    new Uint8Array([share.number, share.threshold, share.total, rp.length]),
    rp,
    new Uint8Array([sealing.credentialId.length >> 8, sealing.credentialId.length & 0xff]),
    sealing.credentialId,
    sealing.prfSalt
  );
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_LEN));
  const inner = fromBase64Url(share.text.slice(PREFIX.length));
  const key = await aesKey(sealing.prfOutput, setId);
  const ciphertext = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: head }, key, inner));
  inner.fill(0);
  const body = concat(head, iv, ciphertext);
  return KEY_PREFIX + toBase64Url(concat(body, await checksum(body)));
}

/** Every key share in a pasted block of text. */
export const extractAllKeyShareTexts = (input: string) => extractCodes(input, KEY_PREFIX);

/** Reads a key share's outside (who it belongs to, which key opens it) without opening it. */
export async function parseKeyShare(input: string): Promise<KeyShare> {
  const text = extractAllKeyShareTexts(input)[0];
  if (!text) throw new ShareError('This is not a LightKPR key share. A key share starts with LKPRK3-.');
  let bytes: Uint8Array;
  try {
    bytes = fromBase64Url(text.slice(KEY_PREFIX.length));
  } catch {
    throw new ShareError('This key share has characters that do not belong in it. Check for a typo.');
  }
  if (bytes.length < 1 + SET_ID_LEN + 4 + 2 + SALT_LEN + IV_LEN + TAG_LEN + CHECKSUM_LEN) {
    throw new ShareError('This key share is incomplete: part of it is missing.');
  }
  const body = bytes.slice(0, -CHECKSUM_LEN);
  const sum = await checksum(body);
  if (!sum.every((b, i) => b === bytes[bytes.length - CHECKSUM_LEN + i])) {
    throw new ShareError('This key share is damaged or has a typo: its checksum does not match.');
  }
  if (body[0] !== VERSION) throw new ShareError(`This key share uses format version ${body[0]}, which this page does not know.`);
  let o = 1;
  const setId = body.slice(o, (o += SET_ID_LEN));
  const [number, threshold, total, rpLen] = body.slice(o, (o += 4));
  const rpId = new TextDecoder().decode(body.slice(o, (o += rpLen)));
  const credLen = (body[o] << 8) | body[o + 1];
  o += 2;
  const credentialId = body.slice(o, (o += credLen));
  const prfSalt = body.slice(o, (o += SALT_LEN));
  const head = body.slice(0, o);
  const iv = body.slice(o, (o += IV_LEN));
  const ciphertext = body.slice(o);
  if (credLen === 0 || credLen > 1023 || credentialId.length !== credLen || prfSalt.length !== SALT_LEN || iv.length !== IV_LEN || ciphertext.length < TAG_LEN + 40) {
    throw new ShareError('This key share is malformed.');
  }
  if (threshold < MIN_SHARES || threshold > total || total > MAX_SHARES || number < 1 || number > total || !HOSTNAME.test(rpId)) {
    throw new ShareError('This key share is malformed.');
  }
  return { setId: hex(setId), number, threshold, total, rpId, credentialId, prfSalt, head, iv, ciphertext, text };
}

/** Opens a key share with the security key's answer; returns the inner share's text. */
export async function unsealShare(k: KeyShare, prfOutput: Uint8Array): Promise<string> {
  const key = await aesKey(prfOutput, unhex(k.setId));
  let inner: Uint8Array;
  try {
    inner = new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: k.iv, additionalData: k.head }, key, k.ciphertext));
  } catch {
    throw new ShareError('This security key does not open this share. Is it the right key?');
  }
  const text = PREFIX + toBase64Url(inner);
  inner.fill(0);
  const share = await parseShare(text);
  if (share.setId !== k.setId || share.number !== k.number || share.threshold !== k.threshold || share.total !== k.total) {
    throw new ShareError('This key share is inconsistent: what is inside does not match its label.');
  }
  return text;
}
