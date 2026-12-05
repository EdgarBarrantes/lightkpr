import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PassphraseNeeded,
  ShareError,
  extractAllShareTexts,
  lockedFileSetId,
  mismatch,
  openFile,
  parseShare,
  unlock,
  type ParsedShare,
  type SecretFile,
} from '../crypto/shares';
import { extractAllKeyShareTexts, parseKeyShare, type KeyShare } from '../crypto/keyshare';
import { madeOnLightkpr, openWithSecurityKey, opensHere } from '../lib/securitykey';
import { nextYear, reminderIcs } from '../lib/ics';
import { SITE } from '../lib/env';
import { BREAKGLASS } from '../lib/brand';
import { legacyMismatch, openLegacyShares, parseLegacyShare, type LegacyShare } from '../crypto/legacy';
import { People } from '../components/People';
import { SetPattern } from '../components/SetPattern';
import { useTitle } from '../lib/useTitle';
import { saveFile } from '../lib/download';
import { formatSize, safeFileName } from '../lib/format';
import { setCode } from '../lib/pattern';

const Scanner = lazy(() => import('../components/Scanner'));

type Added = { kind: 'v3'; share: ParsedShare } | { kind: 'key'; share: KeyShare } | { kind: 'legacy'; share: LegacyShare };

interface Opened {
  message?: string;
  file?: SecretFile;
  fileURLs: string[];
}

export function Open() {
  useTitle(BREAKGLASS ? 'Open a kit' : 'Open a secret');
  const [added, setAdded] = useState<Added[]>([]);
  const [input, setInput] = useState('');
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [scanning, setScanning] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [opening, setOpening] = useState(false);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [copied, setCopied] = useState(false);
  const [locked, setLocked] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const addedRef = useRef<Added[]>([]);
  addedRef.current = added;

  /** Adds every share found in `text`; returns how many were added. */
  const addFrom = useCallback(async (text: string): Promise<number> => {
    const current = [...addedRef.current];
    const messages: string[] = [];
    let count = 0;

    const v3Texts = extractAllShareTexts(text);
    const keyTexts = extractAllKeyShareTexts(text);
    for (const t of keyTexts) {
      try {
        const share = await parseKeyShare(t);
        if (current.some((a) => a.kind === 'legacy')) {
          messages.push('Older and newer shares cannot be mixed: they belong to different secrets.');
          continue;
        }
        const clash = current
          .map((a) =>
            a.kind === 'legacy'
              ? null
              : a.share.setId !== share.setId
                ? 'This share belongs to a different secret than the ones already added.'
                : a.share.number === share.number
                  ? `Share ${share.number} is already added.`
                  : a.share.threshold !== share.threshold || a.share.total !== share.total
                    ? 'This share claims to belong to the same secret but its details differ. One of them was altered.'
                    : null
          )
          .find(Boolean);
        if (clash) {
          messages.push(clash);
          continue;
        }
        current.push({ kind: 'key', share });
        count++;
      } catch (err) {
        messages.push(err instanceof ShareError ? err.message : 'This share could not be read.');
      }
    }
    if (v3Texts.length > 0) {
      for (const t of v3Texts) {
        try {
          const share = await parseShare(t);
          if (current.some((a) => a.kind === 'legacy')) {
            messages.push('Older and newer shares cannot be mixed: they belong to different secrets.');
            continue;
          }
          const clash = current
            .map((a) =>
              a.kind === 'v3'
                ? mismatch(a.share, share)
                : a.kind === 'key' && a.share.setId !== share.setId
                  ? 'This share belongs to a different secret than the ones already added.'
                  : a.kind === 'key' && a.share.number === share.number
                    ? `Share ${share.number} is already added.`
                    : a.kind === 'key' && (a.share.threshold !== share.threshold || a.share.total !== share.total)
                      ? 'This share claims to belong to the same secret but its details differ. One of them was altered.'
                      : null
            )
            .find(Boolean);
          if (clash) {
            messages.push(clash);
            continue;
          }
          current.push({ kind: 'v3', share });
          count++;
        } catch (err) {
          messages.push(err instanceof ShareError ? err.message : 'This share could not be read.');
        }
      }
    } else if (keyTexts.length === 0) {
      const legacy = parseLegacyShare(text);
      if (!legacy) {
        messages.push('No share found in that text. A share code starts with LKPR3- or LKPRK3- (older shares start with {"secretShare").');
      } else if (current.some((a) => a.kind !== 'legacy')) {
        messages.push('Older and newer shares cannot be mixed: they belong to different secrets.');
      } else {
        const clash = current.map((a) => (a.kind === 'legacy' ? legacyMismatch(a.share, legacy) : null)).find(Boolean);
        if (clash) messages.push(clash);
        else {
          current.push({ kind: 'legacy', share: legacy });
          count++;
        }
      }
    }

    if (count > 0) {
      setAdded(current);
      setOpened(null);
    }
    if (messages.length > 0) setNotice({ tone: 'error', text: messages[0] });
    else if (count > 0) setNotice({ tone: 'ok', text: count === 1 ? 'Share added.' : `${count} shares added.` });
    return count;
  }, []);

  // A share arriving in the address (from a scanned QR code), now or while the page is open:
  // take it, then clear the address so it is not left in this tab's back and forward list. (The browser's
  // history, or a camera app, may still have recorded the full link.)
  useEffect(() => {
    const take = async () => {
      let hash = window.location.hash.slice(1);
      try {
        hash = decodeURIComponent(hash);
      } catch {
        /* keep it as it is */
      }
      if (!/LKPRK?3-/i.test(hash)) return;
      history.replaceState(history.state, '', window.location.pathname);
      if ((await addFrom(hash)) > 0) {
        setNotice({ tone: 'ok', text: 'Share added from its QR code. To add the next one here, use "Scan a QR code" on this page rather than the phone camera, which may open a new tab.' });
      }
    };
    void take();
    window.addEventListener('hashchange', take);
    return () => window.removeEventListener('hashchange', take);
  }, [addFrom]);

  const submitPaste = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    if ((await addFrom(input)) > 0) setInput('');
  };

  const remove = (i: number) => {
    setAdded((a) => a.filter((_, j) => j !== i));
    setOpened(null);
    setNotice(null);
  };

  const v3 = added.filter((a): a is Extract<Added, { kind: 'v3' }> => a.kind === 'v3').map((a) => a.share);
  const legacy = added.filter((a): a is Extract<Added, { kind: 'legacy' }> => a.kind === 'legacy').map((a) => a.share);
  const keys = added.filter((a): a is Extract<Added, { kind: 'key' }> => a.kind === 'key').map((a) => a.share);
  const first = v3[0];
  const set = first ?? keys[0];
  const needed = set ? set.threshold : 2;
  const usable = v3.length + legacy.length;
  const waiting = keys.length;
  const enough = usable >= needed;
  /** One share alone: its holder is probably checking it, not opening anything. */
  const lone = added.length === 1 && (v3.length === 1 || keys.length === 1) && !enough;
  const needsFile = !!first?.isFile;

  const pickLocked = async (f: File | undefined) => {
    if (!f) return;
    const bytes = new Uint8Array(await f.arrayBuffer());
    const set = lockedFileSetId(bytes);
    if (!set) return setNotice({ tone: 'error', text: `${f.name} is not a LightKPR locked file.` });
    if (first && set !== first.setId) {
      return setNotice({ tone: 'error', text: `${f.name} belongs to a different secret (set ${setCode(set)}) than these shares (set ${setCode(first.setId)}).` });
    }
    setLocked({ name: f.name, bytes });
    setOpened(null);
    setNotice({ tone: 'ok', text: 'Locked file added.' });
  };

  const [unlocking, setUnlocking] = useState<number | null>(null);
  const stopKey = useRef<AbortController | null>(null);
  const [keyError, setKeyError] = useState<{ number: number; text: string } | null>(null);
  useEffect(() => () => stopKey.current?.abort(), []);
  const unlockKey = async (k: KeyShare) => {
    if (stopKey.current) return; // one key request at a time
    const controller = new AbortController();
    stopKey.current = controller;
    setNotice(null);
    setKeyError(null);
    setUnlocking(k.number);
    try {
      const share = await parseShare(await openWithSecurityKey(k, controller.signal));
      // Compared with the shares there now, not when the key was asked: more may have been added meanwhile.
      const clash = addedRef.current
        .flatMap((a) => (a.kind === 'v3' ? [mismatch(a.share, share)] : []))
        .find(Boolean);
      if (clash) throw new ShareError(clash);
      if (!addedRef.current.some((x) => x.kind === 'key' && x.share.text === k.text)) return;
      setAdded((a) => a.map((x) => (x.kind === 'key' && x.share.text === k.text ? { kind: 'v3', share } : x)));
      setOpened(null);
      setNotice({ tone: 'ok', text: `Share ${share.number} is unlocked.` });
    } catch (err) {
      setKeyError({ number: k.number, text: err instanceof Error ? err.message : 'The security key did not open this share.' });
    } finally {
      stopKey.current = null;
      setUnlocking(null);
    }
  };

  const reminder = () => {
    if (!set) return;
    const ics = reminderIcs({
      title: `Check your LightKPR share (set ${setCode(set.setId)})`,
      description: `Once a year: find your LightKPR share (share ${set.number} of ${set.total}, set ${setCode(set.setId)}) and check it still reads at ${SITE}/restore.${keys.length ? ' It is locked with a security key: on a computer, unlock it with the key and its PIN to check those too.' : ''} One share alone opens nothing. If you cannot find it, tell the person who gave it to you.`,
      start: nextYear(),
      rule: 'FREQ=YEARLY',
    });
    saveFile(ics, `lightkpr-share-${set.number}-yearly-check.ics`, 'text/calendar');
  };

  const open = async () => {
    setOpening(true);
    setNotice(null);
    try {
      if (legacy.length > 0) setOpened(await openLegacyShares(legacy));
      else {
        const result = await unlock(v3, passphrase || undefined);
        if (result.kind === 'text') setOpened({ message: result.message, fileURLs: [] });
        else if (!locked) setNotice({ tone: 'error', text: 'These shares lock a file. Add the locked .lkpr file to open it.' });
        else setOpened({ file: await openFile(result, locked.bytes), fileURLs: [] });
      }
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof PassphraseNeeded || err instanceof Error ? err.message : 'The secret did not open.' });
    } finally {
      setOpening(false);
    }
  };

  const copy = async () => {
    if (!opened?.message) return;
    await navigator.clipboard.writeText(opened.message);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="mx-auto max-w-3xl px-5 pt-6 lg:pt-14">
      <h1 className="text-[2.4rem] font-extrabold leading-[1.05] sm:text-5xl">{BREAKGLASS ? 'Open a break-glass kit' : 'Open a secret'}</h1>
      <p className="mt-4 max-w-prose text-lg leading-relaxed text-slate">
        Add the shares you have: scan their QR codes, or paste the share codes. When enough are here, the {BREAKGLASS ? 'kit' : 'secret'} opens on this screen. Nothing
        you add is sent anywhere, and this works offline.
      </p>

      <div className="mt-8 rounded-3xl border border-fog bg-card p-6 sm:p-8">
        <form onSubmit={submitPaste}>
          <label htmlFor="paste" className="font-display text-lg font-semibold">
            Share code
          </label>
          <textarea
            id="paste"
            className="field mt-2 min-h-[96px] font-mono text-sm"
            placeholder="LKPR3-… or LKPRK3-…  (several at once is fine)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onPaste={(e) => {
              const text = e.clipboardData.getData('text');
              if (text) {
                e.preventDefault();
                addFrom(text).then((n) => n === 0 && setInput(text));
              }
            }}
            autoComplete="off"
            spellCheck={false}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="submit" className="btn-quiet" disabled={!input.trim()}>
              Add share
            </button>
            <button type="button" className="btn-quiet" onClick={() => setScanning((s) => !s)} aria-expanded={scanning}>
              {scanning ? 'Close camera' : 'Scan a QR code'}
            </button>
          </div>
        </form>
        {scanning && (
          <Suspense fallback={<p className="mt-4 text-slate">Loading the scanner…</p>}>
            <Scanner onCode={(t) => void addFrom(t)} onClose={() => setScanning(false)} />
          </Suspense>
        )}
        {notice && (
          <p role={notice.tone === 'error' ? 'alert' : 'status'} className={`mt-4 rounded-xl px-4 py-3 ${notice.tone === 'error' ? 'bg-alert/10 text-alert' : 'bg-sea/10 text-sea'}`}>
            {notice.text}
          </p>
        )}

        <div className="mt-6 border-t border-fog pt-6">
          {added.length === 0 ? (
            <p className="text-slate">No shares added yet.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                {set ? (
                  <div className="flex items-center gap-4">
                    <People total={set.total} threshold={set.threshold} lit={usable} />
                    <p>
                      <strong>
                        {usable} of {set.threshold} needed
                      </strong>
                      <span className="text-slate">
                        {' '}
                        ({set.total} were made{waiting > 0 ? `; ${waiting} added but locked with a security key` : ''})
                      </span>
                    </p>
                  </div>
                ) : (
                  <p>
                    <strong>{plural(added.length)} added.</strong>{' '}
                    <span className="text-slate">Older shares do not say how many are needed: add the ones you have and try.</span>
                  </p>
                )}
                {set && <SetPattern setId={set.setId} />}
              </div>
              <ul className="mt-4 flex flex-wrap gap-2">
                {added.map((a, i) => (
                  <li key={a.share.text} className="flex items-center gap-1 rounded-full bg-paper py-1 pl-3 pr-1 text-sm">
                    {a.kind === 'legacy' ? `Older share ${i + 1}` : `Share ${a.share.number}${a.kind === 'key' ? ' (locked with a security key)' : ''}`}
                    <button
                      type="button"
                      disabled={a.kind === 'key' && unlocking === a.share.number}
                      onClick={() => remove(i)}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-slate hover:bg-fog hover:text-ink"
                      aria-label={`Remove ${a.kind === 'legacy' ? 'this share' : `share ${a.share.number}`}`}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
              {keys.map((k) => (
                <div key={k.text} className="mt-4 rounded-2xl border border-sea/40 bg-sea/5 p-4">
                  <p>
                    <strong>Share {k.number} is locked with a security key.</strong>{' '}
                    {opensHere(k.rpId) ? (
                      <span className="text-slate">
                        On a computer with a recent Chrome or Edge, insert the key it was locked with, then enter the key&rsquo;s PIN and touch it when the browser asks. Too many wrong PINs
                        reset the key and lose the share, so stop if you are unsure.
                      </span>
                    ) : madeOnLightkpr(k.rpId) ? (
                      <span className="text-slate">
                        It can only be unlocked on the lightkpr.com website (not a downloaded copy), with the key, in a recent Chrome or Edge on a
                        computer.
                      </span>
                    ) : (
                      <span className="text-slate">It was not made on the LightKPR website and cannot be unlocked here.</span>
                    )}
                  </p>
                  {opensHere(k.rpId) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" className="btn-quiet" disabled={unlocking !== null} onClick={() => void unlockKey(k)}>
                        {unlocking === k.number ? 'Waiting for the security key…' : `Unlock share ${k.number} with the security key`}
                      </button>
                      {unlocking === k.number && (
                        <button type="button" className="btn-quiet" onClick={() => stopKey.current?.abort()}>
                          Stop waiting
                        </button>
                      )}
                    </div>
                  )}
                  {keyError?.number === k.number && (
                    <p role="alert" className="mt-3 rounded-xl bg-alert/10 px-3 py-2 text-sm text-alert">
                      {keyError.text}
                    </p>
                  )}
                </div>
              ))}
              {lone && set && (
                <div className="mt-4 rounded-2xl bg-paper px-4 py-3">
                  <p>
                    <strong>Just checking your own share?</strong> The code is intact: {keys.length ? 'key-locked share' : 'share'} {set.number} of{' '}
                    {set.total}, set {setCode(set.setId)}. One share alone opens nothing, so you are done: keep the paper safe and close this tab.
                    {keys.length > 0 && opensHere(keys[0].rpId) && ' To check the key and its PIN as well, unlock it above.'} If you are opening
                    the {BREAKGLASS ? 'kit' : 'secret'}, add the other shares.
                  </p>
                  <button type="button" className="btn-quiet mt-3 px-4 py-2 text-sm" onClick={reminder}>
                    Add a yearly check to my calendar
                  </button>
                  <span className="ml-2 text-sm text-slate">A calendar file, without the share.</span>
                </div>
              )}
            </>
          )}

          {needsFile && (
            <div className="mt-5">
              <label htmlFor="locked" className="font-semibold">
                Locked file
              </label>
              <p className="text-sm text-slate">
                These shares are the key to a file, saved as a <span className="font-mono">.lkpr</span> file when the shares were made. It stays on
                this device.
              </p>
              <input
                id="locked"
                type="file"
                accept=".lkpr,application/octet-stream"
                className="mt-2 block w-full text-sm file:mr-3 file:rounded-full file:border file:border-fog file:bg-card file:px-4 file:py-2 file:font-semibold file:text-ink"
                onChange={(e) => void pickLocked(e.target.files?.[0])}
              />
              {locked && (
                <p className="mt-1 text-sm text-sea">
                  {locked.name} ({formatSize(locked.bytes.length)}) belongs to these shares.
                </p>
              )}
            </div>
          )}

          {first?.hasPassphrase && (
            <div className="mt-5">
              <label htmlFor="pass" className="font-semibold">
                Passphrase
              </label>
              <p className="text-sm text-slate">These shares were made with a passphrase. It is not written on any share.</p>
              <input id="pass" type="password" className="field mt-2" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} autoComplete="off" />
            </div>
          )}

          <button
            type="button"
            className={`${lone ? 'btn-quiet' : 'btn-primary'} mt-6 w-full py-3.5 text-lg`}
            disabled={!enough || opening || (first?.hasPassphrase && !passphrase) || (needsFile && !locked)}
            onClick={open}
          >
            {opening
              ? 'Opening…'
              : !enough
                ? needed - usable <= waiting
                  ? waiting > 1
                    ? `Unlock ${needed - usable === 1 ? 'one of the key-locked shares' : `${needed - usable} of the key-locked shares`} above to open`
                    : 'Unlock the key-locked share above to open'
                  : waiting > 0
                    ? `Unlock the key-locked share${waiting > 1 ? 's' : ''} and add ${needed - usable - waiting} more to open`
                    : `Add ${needed - usable} more to open`
                : needsFile && !locked
                  ? 'Add the locked file to open'
                  : BREAKGLASS
                    ? 'Open the kit'
                    : 'Open the secret'}
          </button>
        </div>
      </div>

      {opened && (
        <section
          aria-labelledby="secret-heading"
          className="night deal mt-8 rounded-3xl p-6 sm:p-8"
          ref={(el) => el?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="secret-heading" className="text-2xl font-extrabold">
              {BREAKGLASS ? 'The kit' : 'The secret'}
            </h2>
            <div className="flex gap-2">
              {opened.message !== undefined && (
                <button type="button" className="btn rounded-full bg-lamp px-4 py-2 text-[#14233A]" onClick={copy}>
                  {copied ? 'Copied' : 'Copy'}
                </button>
              )}
              <button type="button" className="btn rounded-full bg-white/10 px-4 py-2 text-[#F5F7F6] hover:bg-white/20" onClick={() => setOpened(null)}>
                Hide
              </button>
            </div>
          </div>
          {opened.message !== undefined && (
            <pre
              className={`mt-5 rounded-2xl bg-white/[0.06] p-5 leading-relaxed ${
                BREAKGLASS ? 'whitespace-pre-wrap font-mono text-base [overflow-wrap:anywhere]' : 'whitespace-pre-wrap break-words font-sans text-lg'
              }`}
            >
              {opened.message}
            </pre>
          )}
          {opened.file && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/[0.06] p-5">
              <div className="min-w-0">
                <p className="break-all text-lg font-semibold">{safeFileName(opened.file.name)}</p>
                <p className="text-sm text-white/70">{formatSize(opened.file.data.length)}</p>
              </div>
              <button
                type="button"
                className="btn rounded-full bg-lamp px-5 py-2.5 text-[#14233A]"
                onClick={() => saveFile(opened.file!.data, safeFileName(opened.file!.name), 'application/octet-stream')}
              >
                Save the file
              </button>
              <p className="w-full text-sm text-white/70">
                The file is exactly what was locked, but LightKPR cannot tell whether it is safe. Open it only if you trust whoever made the shares.
              </p>
            </div>
          )}
          {opened.fileURLs.length > 0 && (
            <div className="mt-5">
              <h3 className="text-lg font-semibold">Linked files</h3>
              <p className="text-sm text-white/70">Saved with this older share. They download from wherever they were stored.</p>
              <ul className="mt-2 space-y-1">
                {opened.fileURLs.map((u) => (
                  <li key={u}>
                    <a href={u} target="_blank" rel="noopener noreferrer" className="break-all text-[#F4B942]">
                      {u}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-5 text-sm text-white/70">
            {opened.file
              ? 'Once saved, the file sits unencrypted on this device. Delete it when you no longer need it there.'
              : 'Anyone who can see this screen can read it. Hide it, or close the tab, when you are done.'}
          </p>
        </section>
      )}

      <p className="mt-10 text-slate">
        {BREAKGLASS ? (
          <>
            Need kits for your own team? <Link to="/">Make kits</Link>
          </>
        ) : (
          <>
            Want to make shares of your own? <Link to="/">Split a secret</Link>
          </>
        )}
      </p>
    </div>
  );
}

const plural = (n: number) => `${n} ${n === 1 ? 'share' : 'shares'}`;
