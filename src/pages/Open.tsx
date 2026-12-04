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
import { legacyMismatch, openLegacyShares, parseLegacyShare, type LegacyShare } from '../crypto/legacy';
import { People } from '../components/People';
import { SetPattern } from '../components/SetPattern';
import { useTitle } from '../lib/useTitle';
import { saveFile } from '../lib/download';
import { formatSize, safeFileName } from '../lib/format';
import { setCode } from '../lib/pattern';

const Scanner = lazy(() => import('../components/Scanner'));

type Added = { kind: 'v3'; share: ParsedShare } | { kind: 'legacy'; share: LegacyShare };

interface Opened {
  message?: string;
  file?: SecretFile;
  fileURLs: string[];
}

export function Open() {
  useTitle('Open a secret');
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
    if (v3Texts.length > 0) {
      for (const t of v3Texts) {
        try {
          const share = await parseShare(t);
          if (current.some((a) => a.kind === 'legacy')) {
            messages.push('Older and newer shares cannot be mixed: they belong to different secrets.');
            continue;
          }
          const clash = current.map((a) => (a.kind === 'v3' ? mismatch(a.share, share) : null)).find(Boolean);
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
    } else {
      const legacy = parseLegacyShare(text);
      if (!legacy) {
        messages.push('No share found in that text. A share code starts with LKPR3- (older shares start with {"secretShare").');
      } else if (current.some((a) => a.kind === 'v3')) {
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

  // A share arriving in the address (from a scanned QR code): take it, then clear the address.
  useEffect(() => {
    if (window.location.hash.includes('LKPR3-')) {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      history.replaceState(null, '', window.location.pathname);
      addFrom(hash);
    }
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
  const first = v3[0];
  const needed = first ? first.threshold : 2;
  const enough = added.length >= needed;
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
      <h1 className="text-[2.4rem] font-extrabold leading-[1.05] sm:text-5xl">Open a secret</h1>
      <p className="mt-4 max-w-prose text-lg leading-relaxed text-slate">
        Add the shares you have: scan their QR codes, or paste the share codes. When enough are here, the secret opens on this screen. Nothing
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
            placeholder="LKPR3-…  (several at once is fine)"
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
                {first ? (
                  <div className="flex items-center gap-4">
                    <People total={first.total} threshold={first.threshold} lit={added.length} />
                    <p>
                      <strong>
                        {added.length} of {first.threshold} needed
                      </strong>
                      <span className="text-slate"> ({first.total} were made)</span>
                    </p>
                  </div>
                ) : (
                  <p>
                    <strong>{plural(added.length)} added.</strong>{' '}
                    <span className="text-slate">Older shares do not say how many are needed: add the ones you have and try.</span>
                  </p>
                )}
                {first && <SetPattern setId={first.setId} />}
              </div>
              <ul className="mt-4 flex flex-wrap gap-2">
                {added.map((a, i) => (
                  <li key={a.share.text} className="flex items-center gap-1 rounded-full bg-paper py-1 pl-3 pr-1 text-sm">
                    {a.kind === 'v3' ? `Share ${a.share.number}` : `Older share ${i + 1}`}
                    <button
                      type="button"
                      onClick={() => remove(i)}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-slate hover:bg-fog hover:text-ink"
                      aria-label={`Remove ${a.kind === 'v3' ? `share ${a.share.number}` : 'this share'}`}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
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
            className="btn-primary mt-6 w-full py-3.5 text-lg"
            disabled={!enough || opening || (first?.hasPassphrase && !passphrase) || (needsFile && !locked)}
            onClick={open}
          >
            {opening
              ? 'Opening…'
              : !enough
                ? `Add ${needed - added.length} more to open`
                : needsFile && !locked
                  ? 'Add the locked file to open'
                  : 'Open the secret'}
          </button>
        </div>
      </div>

      {opened && (
        <section aria-labelledby="secret-heading" className="night deal mt-8 rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="secret-heading" className="text-2xl font-extrabold">
              The secret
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
            <pre className="mt-5 whitespace-pre-wrap break-words rounded-2xl bg-white/[0.06] p-5 font-sans text-lg leading-relaxed">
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
        Want to make shares of your own? <Link to="/">Split a secret</Link>
      </p>
    </div>
  );
}

const plural = (n: number) => `${n} ${n === 1 ? 'share' : 'shares'}`;
