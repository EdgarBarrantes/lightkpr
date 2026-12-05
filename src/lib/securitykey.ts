/** Talks to a security key (YubiKey or similar) through WebAuthn's PRF extension. See crypto/keyshare.ts. */
import { ShareError, parseShare } from '../crypto/shares';
import { parseKeyShare, sealShare, unsealShare, type KeyShare } from '../crypto/keyshare';
import { STANDALONE } from './env';
import { BREAKGLASS } from './brand';

const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const TIMEOUT = 90_000;

/**
 * The relying party every LightKPR address uses, so a share locked on breakglass.lightkpr.com also
 * opens on lightkpr.com. (Browsers let any subdomain claim its parent domain; see docs/FORMAT.md.)
 */
export function rpIdFor(hostname: string): string {
  return hostname === 'lightkpr.com' || hostname.endsWith('.lightkpr.com') ? 'lightkpr.com' : hostname;
}

/** Whether this page can use a security key at all. The downloaded copy (a file) cannot. */
export function securityKeyAvailable(): boolean {
  return !STANDALONE && typeof window !== 'undefined' && window.isSecureContext && /^https?:$/.test(location.protocol) && 'PublicKeyCredential' in window;
}

/** Whether a key share made for `rpId` can be opened from this page. */
export const opensHere = (rpId: string) => securityKeyAvailable() && rpIdFor(location.hostname) === rpId;

/** Whether a key share was made on LightKPR's own website (anything else is not named to the user). */
export const madeOnLightkpr = (rpId: string) => rpId === 'lightkpr.com';

const PRF_MISSING =
  'This key, or this browser, cannot do what LightKPR needs. Most YubiKey 5 keys work, in a recent Chrome or Edge on a computer. (Technically: the WebAuthn PRF extension, hmac-secret on the key.)';

function explain(err: unknown, opening: boolean): never {
  if (err instanceof ShareError) throw err;
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'AbortError') throw new ShareError('Stopped waiting for the security key. Nothing was changed.');
  if (name === 'NotAllowedError') {
    throw new ShareError(
      opening
        ? 'No answer from the security key. It may have been cancelled or timed out, the PIN was wrong, or it is not the key this share was locked with. Try again with the right key.'
        : 'No answer from the security key: the request was cancelled or timed out, or the PIN was wrong. Try again.'
    );
  }
  if (name === 'InvalidStateError') {
    throw new ShareError(
      `This key already locks another share of this ${BREAKGLASS ? 'kit' : 'secret'}. Use a different key for each share, or one key would count twice.`
    );
  }
  if (name === 'SecurityError') throw new ShareError('Security keys cannot be used from this address.');
  if (name === 'NotSupportedError') throw new ShareError(PRF_MISSING);
  throw new ShareError('The security key could not be used in this browser.');
}

type PrfResults = { enabled?: boolean; results?: { first?: BufferSource } };
const prfOf = (cred: PublicKeyCredential) => (cred.getClientExtensionResults() as { prf?: PrfResults }).prf;

function bytesOf(b: BufferSource): Uint8Array {
  return b instanceof ArrayBuffer ? new Uint8Array(b.slice(0)) : new Uint8Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}

async function evaluate(rpId: string, credentialId: Uint8Array, prfSalt: Uint8Array, signal?: AbortSignal): Promise<Uint8Array> {
  const cred = (await navigator.credentials.get({
    signal,
    publicKey: {
      rpId,
      challenge: random(32),
      allowCredentials: [{ type: 'public-key', id: credentialId }],
      userVerification: 'required',
      timeout: TIMEOUT,
      // @ts-expect-error: not yet in TypeScript's DOM types
      hints: ['security-key'],
      extensions: { prf: { eval: { first: prfSalt } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;
  const first = cred && prfOf(cred)?.results?.first;
  if (!first) throw new ShareError(PRF_MISSING);
  const out = bytesOf(first);
  if (out.length !== 32) throw new ShareError(PRF_MISSING);
  return out;
}

/**
 * A synced passkey (a phone or password manager) is not a key in a drawer: it lives in a cloud
 * account. Refused when the browser reports it (backup-eligible flag, or a phone/built-in transport).
 */
function refuseSynced(cred: PublicKeyCredential) {
  const response = cred.response as AuthenticatorAttestationResponse;
  const transports = typeof response.getTransports === 'function' ? response.getTransports() : [];
  // Every browser with PRF has getAuthenticatorData. Without it the flags cannot be trusted, so refuse.
  const data = typeof response.getAuthenticatorData === 'function' ? new Uint8Array(response.getAuthenticatorData()) : null;
  const backupEligible = !data || data.length <= 32 || (data[32] & 0x08) !== 0;
  if (backupEligible || cred.authenticatorAttachment === 'platform' || transports.includes('hybrid') || transports.includes('internal')) {
    throw new ShareError(
      'That was a passkey on a phone, computer or password manager, which can be synced to an online account. LightKPR only accepts a separate security key, such as a YubiKey. (You can delete the new LightKPR passkey from that device.)'
    );
  }
}

/**
 * Registers a new credential on the security key and locks `shareText` with it.
 * Two touches: one to register, one to compute the key. `exclude` lists credentials already used
 * for this secret, so one key cannot quietly lock two shares. Returns the key share and its credential.
 */
export async function lockWithSecurityKey(
  shareText: string,
  name: string,
  exclude: Uint8Array[] = [],
  signal?: AbortSignal
): Promise<{ sealed: string; credentialId: Uint8Array }> {
  const rpId = rpIdFor(location.hostname);
  try {
    const cred = (await navigator.credentials.create({
      signal,
      publicKey: {
        rp: { id: rpId, name: 'LightKPR' },
        user: { id: random(16), name, displayName: name },
        challenge: random(32),
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -8 },
          { type: 'public-key', alg: -257 },
        ],
        excludeCredentials: exclude.map((id) => ({ type: 'public-key' as const, id })),
        authenticatorSelection: { authenticatorAttachment: 'cross-platform', residentKey: 'discouraged', requireResidentKey: false, userVerification: 'required' },
        attestation: 'none',
        timeout: TIMEOUT,
        // @ts-expect-error: not yet in TypeScript's DOM types
        hints: ['security-key'],
        extensions: { prf: {} } as AuthenticationExtensionsClientInputs,
      },
    })) as PublicKeyCredential | null;
    if (!cred) throw new ShareError('No security key was registered.');
    refuseSynced(cred);
    if (prfOf(cred)?.enabled === false) throw new ShareError(PRF_MISSING);
    const credentialId = new Uint8Array(cred.rawId);
    const prfSalt = random(32);
    const prfOutput = await evaluate(rpId, credentialId, prfSalt, signal);
    try {
      const sealed = await sealShare(shareText, { rpId, credentialId, prfSalt, prfOutput });
      // Read it back before the plain share is replaced.
      const back = await unsealShare(await parseKeyShare(sealed), prfOutput);
      if (back !== (await parseShare(shareText)).text) throw new ShareError('The locked share did not pass its check. The share was not changed.');
      return { sealed, credentialId };
    } finally {
      prfOutput.fill(0);
    }
  } catch (err) {
    explain(err, false);
  }
}

/** Asks the security key to open a key share; returns the share inside. */
export async function openWithSecurityKey(k: KeyShare, signal?: AbortSignal): Promise<string> {
  if (!securityKeyAvailable()) throw new ShareError('Security keys work only on the website, not in the downloaded copy.');
  if (!opensHere(k.rpId)) {
    throw new ShareError(
      madeOnLightkpr(k.rpId) ? 'Open this share on lightkpr.com: security keys only answer there.' : 'This key share was not made on the LightKPR website and cannot be opened here.'
    );
  }
  try {
    const out = await evaluate(k.rpId, k.credentialId, k.prfSalt, signal);
    try {
      return await unsealShare(k, out);
    } finally {
      out.fill(0);
    }
  } catch (err) {
    explain(err, true);
  }
}
