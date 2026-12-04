/**
 * Reads shares made by LightKPR before December 2026 (JSON documents, format v1/v2), so
 * nobody's old paper shares stop working. New shares are never made in this format.
 *
 * Old scheme: the AES-256-GCM ciphertext (as base64 text) and its key (base64 text) were each
 * split with Shamir. Optionally the "key" was an ML-KEM secret key with the KEM ciphertext
 * stored on every share.
 */
import { combine } from 'shamir-secret-sharing';

export type LegacyAlgorithm = 'AES-GCM' | 'ML-KEM-768' | 'ML-KEM-1024';

export interface LegacyShare {
  version: 'legacy';
  secretShare: string;
  keyShare: string;
  algorithm: LegacyAlgorithm;
  mlkemCiphertext?: string;
  /** Canonical JSON, used to spot duplicates. */
  text: string;
}

export interface LegacyResult {
  message: string;
  fileURLs: string[];
}

const ALGORITHMS: LegacyAlgorithm[] = ['AES-GCM', 'ML-KEM-768', 'ML-KEM-1024'];

function b64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Returns the legacy share in `input`, or null when it is not one. */
export function parseLegacyShare(input: string): LegacyShare | null {
  const start = input.indexOf('{');
  const end = input.lastIndexOf('}');
  if (start < 0 || end < start) return null;
  let doc: Record<string, unknown>;
  try {
    doc = JSON.parse(input.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!doc || typeof doc.secretShare !== 'string' || typeof doc.keyShare !== 'string') return null;
  const algorithm = (doc.algorithm as LegacyAlgorithm | undefined) ?? 'AES-GCM';
  if (!ALGORITHMS.includes(algorithm)) return null;
  const mlkemCiphertext = typeof doc.mlkemCiphertext === 'string' ? doc.mlkemCiphertext : undefined;
  const canonical = { secretShare: doc.secretShare, keyShare: doc.keyShare, algorithm, mlkemCiphertext };
  return { version: 'legacy', ...canonical, text: JSON.stringify(canonical) };
}

export function legacyMismatch(a: LegacyShare, b: LegacyShare): string | null {
  if (a.text === b.text) return 'This share is already added.';
  if (a.algorithm !== b.algorithm || a.mlkemCiphertext !== b.mlkemCiphertext) {
    return 'This share belongs to a different secret than the ones already added.';
  }
  return null;
}

async function aesDecrypt(data: Uint8Array, rawKey: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12));
  return new TextDecoder().decode(plain);
}

export async function openLegacyShares(shares: LegacyShare[]): Promise<LegacyResult> {
  const dec = new TextDecoder();
  let message: string;
  try {
    const encrypted = dec.decode(await combine(shares.map((s) => b64(s.secretShare))));
    const keyText = dec.decode(await combine(shares.map((s) => b64(s.keyShare))));
    const { algorithm, mlkemCiphertext } = shares[0];
    let aesKey = b64(keyText);
    if (algorithm !== 'AES-GCM') {
      if (!mlkemCiphertext) throw new Error('missing ML-KEM ciphertext');
      const { MlKem768, MlKem1024 } = await import('mlkem');
      const kem = algorithm === 'ML-KEM-768' ? new MlKem768() : new MlKem1024();
      aesKey = await kem.decap(b64(mlkemCiphertext), aesKey);
    }
    message = await aesDecrypt(b64(encrypted), aesKey);
  } catch {
    throw new Error('These older shares did not open. Old shares do not say how many are needed: try adding another one.');
  }
  try {
    const parsed = JSON.parse(message);
    if (parsed && typeof parsed === 'object' && 'secret' in parsed) {
      return {
        message: typeof parsed.secret === 'string' ? parsed.secret : JSON.stringify(parsed.secret),
        fileURLs: Array.isArray(parsed.fileURLs) ? parsed.fileURLs.filter((u: unknown) => typeof u === 'string') : [],
      };
    }
  } catch {
    // plain text payload
  }
  return { message, fileURLs: [] };
}
