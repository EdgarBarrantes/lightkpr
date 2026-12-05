import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MAX_FILE_BYTES,
  MAX_MESSAGE_BYTES,
  MAX_SHARES,
  MIN_SHARES,
  ShareError,
  checkShares,
  createFileShares,
  createShares,
  messageBytes,
  parseShare,
} from '../crypto/shares';
import { People } from '../components/People';
import { SetPattern } from '../components/SetPattern';
import { Stepper } from '../components/Stepper';
import { KeyLockStatus, ShareTicket } from '../components/ShareTicket';
import { saveFile } from '../lib/download';
import { forPdf, formatSize } from '../lib/format';
import { SITE, STANDALONE, siteUrl } from '../lib/env';
import { nextYear, reminderIcs } from '../lib/ics';
import { securityKeyAvailable } from '../lib/securitykey';
import { useKeyLock } from '../lib/useKeyLock';
import { setCode } from '../lib/pattern';
import { useOnline } from '../lib/useOnline';
import { QR_TEXT_LIMIT, shareQr } from '../lib/qr';
import { useLeaveGuard } from '../lib/unsaved';
import { useTitle } from '../lib/useTitle';
import { TEMPLATES, countBlanks, leftovers, nextBlank, type Template } from '../lib/templates';
import type { ShareSheet } from '../lib/pdf';


interface Made {
  shares: string[];
  qrs: (string | null)[];
  setId: string;
  total: number;
  threshold: number;
  hasPassphrase: boolean;
  label: string;
  /** How many groups of `threshold` shares were opened right after making them. */
  checked: number;
  /** File mode: the locked file, to save next to the shares. */
  locked?: Uint8Array;
  lockedName?: string;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function Composer({ onMade }: { onMade: (m: Made) => void }) {
  const [mode, setMode] = useState<'text' | 'file'>('text');
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');
  const [total, setTotal] = useState(3);
  const [threshold, setThreshold] = useState(2);
  const [label, setLabel] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bytes = messageBytes(message);
  // Skipped for absurdly long pastes, which are refused anyway.
  const todo = bytes <= MAX_MESSAGE_BYTES * 2 ? leftovers(message) : [];
  const blanks = bytes <= MAX_MESSAGE_BYTES * 2 ? countBlanks(message) : 0;
  /** The exact text the user was warned about: the warning only holds while the text is unchanged. */
  const [warnedFor, setWarnedFor] = useState<string | null>(null);
  const warned = warnedFor === message && blanks > 0;
  const secretRef = useRef<HTMLTextAreaElement>(null);
  const [undo, setUndo] = useState<{ before: string; inserted: string } | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  // The box grows with the text (up to most of the screen), so a template has no hidden part.
  useLayoutEffect(() => {
    const el = secretRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight + 2, Math.round(window.innerHeight * 0.75))}px`;
  }, [message, mode]);

  /** Puts the cursor on the next blank, so typing replaces it, and scrolls it into view. */
  const goToBlank = (text: string, from: number) => {
    const at = nextBlank(text, from);
    const el = secretRef.current;
    if (!el) return;
    el.focus();
    if (!at) return;
    el.setSelectionRange(at[0], at[1]);
    el.scrollTop = Math.max(0, (at[0] / Math.max(1, text.length)) * el.scrollHeight - el.clientHeight / 3);
    // The page too: the selected line (estimated from its place in the text) should be on screen.
    const line = el.getBoundingClientRect().top + (at[0] / Math.max(1, text.length)) * el.scrollHeight - el.scrollTop;
    if (line < 80 || line > window.innerHeight - 80) window.scrollBy({ top: line - window.innerHeight / 3 });
  };
  /** Whether a template is still in the text: some of its own wording, not only its first line, is there. */
  const present = (t: Template) => {
    const lines = t.text.split('\n').filter((l) => l.trim().length > 12 && !l.includes('['));
    const found = lines.filter((l) => message.includes(l.trim())).length;
    return found >= Math.min(2, lines.length) && found > 0;
  };
  const addTemplate = (t: Template) => {
    setGuideOpen(false);
    if (present(t)) {
      const first = t.text.split('\n').find((l) => message.includes(l.trim()) && l.trim()) ?? '';
      return goToBlank(message, Math.max(0, message.indexOf(first.trim())));
    }
    const before = message;
    const joined = before.trim() ? `${before.trimEnd()}\n\n` : '';
    const text = joined + t.text;
    setMessage(text);
    setUndo({ before, inserted: text });
    requestAnimationFrame(() => goToBlank(text, joined.length));
  };
  const undoTemplate = () => {
    if (!undo) return;
    if (message !== undo.inserted && !window.confirm('Undoing the template also removes what you typed since adding it. Undo anyway?')) return;
    setMessage(undo.before);
    setUndo(null);
    secretRef.current?.focus();
  };
  const tooLong = bytes > MAX_MESSAGE_BYTES;
  const passMismatch = passphrase.length > 0 && passphrase !== confirm;

  const changeTotal = (n: number) => {
    setTotal(n);
    if (threshold > n) setThreshold(n);
  };

  const fileTooBig = !!file && file.size > MAX_FILE_BYTES;
  const ready = mode === 'text' ? !!message.trim() && !tooLong : !!file && !fileTooBig;

  const pickFile = (f: File | null | undefined) => {
    setError(null);
    setFile(f ?? null);
  };

  /** `force` comes only from the alert's own button (type="button"), so Enter in any field cannot approve blanks. */
  const make = async (e?: React.FormEvent, force = false) => {
    e?.preventDefault();
    if (passMismatch) return setError('The two passphrases are different.');
    if (mode === 'text' && blanks > 0 && !(force && warned)) {
      setError(null);
      setWarnedFor(message);
      return;
    }
    setBusy(true);
    setError(null);
    const options = { total, threshold, passphrase: passphrase || undefined };
    try {
      let shares: string[];
      let locked: Uint8Array | undefined;
      if (mode === 'file' && file) {
        const data = new Uint8Array(await file.arrayBuffer());
        ({ shares, locked } = await createFileShares({ name: file.name, type: file.type, data }, options));
        data.fill(0);
      } else {
        shares = await createShares(message, options);
      }
      // Read every share back and open the secret with it before showing anything.
      let checked: number;
      try {
        checked = await checkShares(shares, options.passphrase, locked);
      } catch {
        throw new ShareError('The new shares did not pass their check, so they are not shown. Nothing was saved or sent. Please try again.');
      }
      const first = await parseShare(shares[0]);
      const qrs = await Promise.all(shares.map(shareQr));
      setMessage('');
      setUndo(null);
      setWarnedFor(null);
      setFile(null);
      setPassphrase('');
      setConfirm('');
      onMade({
        shares,
        qrs,
        setId: first.setId,
        total,
        threshold,
        hasPassphrase: first.hasPassphrase,
        label: label.trim(),
        checked,
        locked,
        lockedName: locked ? `lightkpr-${setCode(first.setId)}.lkpr` : undefined,
      });
    } catch (err) {
      setError(
        err instanceof ShareError
          ? err.message
          : err instanceof RangeError || (err instanceof DOMException && err.name === 'NotReadableError')
            ? 'This browser could not read or encrypt the file: it may be too large for this device. Try a smaller file.'
            : 'Something went wrong while making the shares. Nothing was saved or sent.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={make} translate="no" className="rounded-3xl border border-fog bg-card p-6 shadow-[0_24px_60px_-40px_rgb(var(--ink)/0.5)] sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor={mode === 'text' ? 'secret' : 'file'} className="font-display text-lg font-semibold">
          Your secret
        </label>
        <div role="radiogroup" aria-label="What to split" className="flex rounded-full bg-paper p-1 text-sm">
          {(['text', 'file'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={`rounded-full px-3.5 py-1 font-semibold ${mode === m ? 'bg-card text-ink shadow-sm' : 'text-slate hover:text-ink'}`}
            >
              {m === 'text' ? 'Text' : 'A file'}
            </button>
          ))}
        </div>
      </div>
      {mode === 'text' ? (
        <>
          <textarea
            id="secret"
            className="field mt-2 min-h-[150px] resize-y text-[1.05rem] leading-relaxed"
            placeholder="A password, a recovery phrase, where the key is, a letter…"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              // Emptied: drop the copies kept for Undo and the warning, so no old text lingers.
              if (!e.target.value.trim()) {
                setUndo(null);
                setWarnedFor(null);
              }
            }}
            autoCorrect="off"
            autoCapitalize="off"
            data-gramm="false"
            data-gramm_editor="false"
            data-enable-grammarly="false"
            data-lt-active="false"
            ref={secretRef}
            rows={5}
            aria-describedby="secret-help secret-blanks"
            autoComplete="off"
            spellCheck={false}
          />
          <p id="secret-help" className={`mt-1.5 text-sm ${tooLong ? 'text-alert' : 'text-slate'}`} aria-live="polite">
            {tooLong
              ? `Too long by ${bytes - MAX_MESSAGE_BYTES} bytes. Shorten it to fit, or split it as a file.`
              : bytes > QR_TEXT_LIMIT
                ? 'Long enough that the shares will be text only, without a QR code. They work just as well, typed or pasted.'
                : bytes === QR_TEXT_LIMIT
                  ? 'No room left for QR codes: any more and the shares will be text only.'
                  : bytes > QR_TEXT_LIMIT - 200
                    ? `Room for about ${plural(QR_TEXT_LIMIT - bytes, 'more character', 'more characters')} with QR codes (accented letters count double). Nothing is sent anywhere.`
                  : 'Stays in this tab. Nothing is sent anywhere.'}
          </p>
          {blanks > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-lamp/20 px-3 py-2 text-sm">
              <span id="secret-blanks" role="status">
                {plural(blanks, 'blank', 'blanks')} from the template still to fill in, such as {todo[0]}.
              </span>
              <button
                type="button"
                className="font-semibold text-sea underline underline-offset-2"
                onClick={() => goToBlank(message, secretRef.current?.selectionEnd ?? 0)}
              >
                Go to the next blank
              </button>
            </div>
          )}
          {undo && (
            <button type="button" className="mt-1.5 text-sm font-semibold text-sea underline underline-offset-2" onClick={undoTemplate}>
              Undo adding the template
            </button>
          )}
          <Guide open={guideOpen} onToggle={setGuideOpen} onPick={addTemplate} />
        </>
      ) : (
        <>
          <label
            className="mt-2 flex min-h-[150px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-fog bg-paper px-4 py-6 text-center hover:border-sea"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              pickFile(e.dataTransfer.files[0]);
            }}
          >
            <input id="file" type="file" className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} />
            {file ? (
              <>
                <span className="break-all font-semibold">{file.name}</span>
                <span className="text-sm text-slate">{formatSize(file.size)}. Click to choose another.</span>
              </>
            ) : (
              <>
                <span className="font-semibold text-sea">Choose a file, or drop it here</span>
                <span className="text-sm text-slate">Up to {MAX_FILE_BYTES / 1024 / 1024} MB</span>
              </>
            )}
          </label>
          <p className={`mt-1.5 text-sm ${fileTooBig ? 'text-alert' : 'text-slate'}`} aria-live="polite">
            {fileTooBig
              ? `This file is ${formatSize(file!.size)}; the limit is ${MAX_FILE_BYTES / 1024 / 1024} MB.`
              : 'The file is locked into a separate .lkpr file that you keep anywhere; the shares hold its key. Both are needed to open it.'}
          </p>
        </>
      )}

      <div className="mt-6 space-y-4 border-t border-fog pt-6">
        <Stepper label="Shares to make" value={total} min={MIN_SHARES} max={MAX_SHARES} onChange={changeTotal} />
        <Stepper label="Needed to open it" value={threshold} min={MIN_SHARES} max={total} onChange={setThreshold} />
        <div className="flex items-center gap-4 rounded-2xl bg-paper px-4 py-3">
          <People total={total} threshold={threshold} />
          <p className="text-sm leading-snug text-ink">
            Any {threshold} of {total} people together can open it.{' '}
            <span className="text-slate">
              {total - threshold === 0
                ? 'Every share is needed, so none can be lost.'
                : `${plural(total - threshold, 'share', 'shares')} can be lost without losing the secret.`}
            </span>
          </p>
        </div>
      </div>

      <details className="group mt-5">
        <summary className="cursor-pointer list-none text-sea marker:hidden">
          <span className="underline decoration-1 underline-offset-2">More options</span>
          <span className="text-slate">: a label for the shares, a passphrase</span>
        </summary>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="label" className="font-semibold">
              Label <span className="font-normal text-slate">(printed on every share, not secret)</span>
            </label>
            <input
              id="label"
              className="field mt-1.5"
              placeholder="For example: Access to the family password manager"
              value={label}
              maxLength={120}
              onChange={(e) => setLabel(e.target.value)}
            />
            {forPdf(label) === null && <p className="mt-1 text-sm text-slate">The PDF cannot print some of these letters, so the cards leave a line instead.</p>}
          </div>
          <div>
            <label htmlFor="pass" className="font-semibold">
              Passphrase <span className="font-normal text-slate">(optional)</span>
            </label>
            <p className="mt-0.5 text-sm text-slate">
              Then the shares alone are not enough: whoever opens the secret also needs this passphrase. If it is forgotten, the secret is gone
              for good. Give it to someone separately, or leave it with your will. Opening takes a moment longer: that slowness is what makes
              guessing it expensive. Several random words make a strong one.
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <input id="pass" type="password" className="field" placeholder="Passphrase" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} autoComplete="new-password" />
              <input
                type="password"
                className="field"
                placeholder="Same passphrase again"
                aria-label="Repeat the passphrase"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            {passMismatch && confirm.length > 0 && <p className="mt-1.5 text-sm text-alert">The two passphrases are different.</p>}
          </div>
        </div>
      </details>

      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-alert/10 px-4 py-3 text-alert">
          {error}
        </p>
      )}
      {mode === 'text' && warned && (
        <div role="alert" className="mt-5 rounded-xl bg-lamp/20 px-4 py-3">
          <p>
            {plural(blanks, 'blank', 'blanks')} from the template, such as {todo[0]}, {blanks === 1 ? 'is' : 'are'} still in your text. Whoever opens
            the shares will read {blanks === 1 ? 'it' : 'them'} exactly as written.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn-quiet px-4 py-2 text-sm" onClick={() => goToBlank(message, 0)}>
              Fill them in
            </button>
            <button type="button" className="btn-quiet px-4 py-2 text-sm" disabled={busy} onClick={() => void make(undefined, true)}>
              Make the shares with the blanks
            </button>
          </div>
        </div>
      )}
      <button type="submit" className="btn-primary mt-6 w-full py-3.5 text-lg" disabled={busy || !ready || passMismatch}>
        {busy ? 'Making and checking the shares…' : `Make ${total} shares`}
      </button>
    </form>
  );
}

/** Help with what to write: starting points, and what makes a good one. */
function Guide({ open, onToggle, onPick }: { open: boolean; onToggle: (open: boolean) => void; onPick: (t: Template) => void }) {
  return (
    <details className="mt-3 rounded-xl bg-paper px-4 py-3" open={open} onToggle={(e) => onToggle(e.currentTarget.open)}>
      <summary className="cursor-pointer font-semibold text-sea">Not sure what to write?</summary>
      <div className="mt-3 space-y-3 text-sm leading-relaxed">
        <p className="text-slate">
          Start from one of these. It is added below anything you already wrote, and the cursor jumps to the first [blank]: just type over it.
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Templates to start from">
          {TEMPLATES.map((t) => (
            <button key={t.id} type="button" className="btn-quiet px-3 py-1.5 text-sm" onClick={() => onPick(t)}>
              {t.name}
            </button>
          ))}
        </div>
        <ul className="list-disc space-y-1 pl-5 text-slate marker:text-slate">
          <li>
            <strong className="text-ink">Write where things are and how to get in,</strong> not everything you own. The master password of a password
            manager opens the rest, and stays right when other passwords change.
          </li>
          <li>
            <strong className="text-ink">Write for the person who will read it,</strong> on a bad day: what to do first, whom to call.
          </li>
          <li>
            <strong className="text-ink">Whoever opens it gets everything in it,</strong> even while you are alive. Choose the people and the
            number needed with that in mind. A note inside the secret, such as &ldquo;use only if&hellip;&rdquo;, is only read once it is open: it
            cannot stop anyone. Many password managers also have an emergency access feature of their own.
          </li>
          <li>
            <strong className="text-ink">It will go out of date.</strong> When something important changes, make new shares. Old shares still open
            the old text, so also change anything in it that still works, such as PINs and recovery codes.
          </li>
          <li>
            <strong className="text-ink">Up to about 1,000 characters fits a QR code.</strong> Longer text still works, as share codes without a QR
            code; above about 4,000, split it as a file.
          </li>
        </ul>
      </div>
    </details>
  );
}

/** What the cards say beyond the share itself. Nothing here is secret, but it is printed. */
interface CardText {
  from: string;
  when: string;
  listHolders: boolean;
}

function CardFields({ value, onChange }: { value: CardText; onChange: (v: CardText) => void }) {
  return (
    <div className="mt-8 rounded-3xl border border-fog bg-card p-6">
      <h3 className="text-2xl font-extrabold">What the cards tell your people</h3>
      <p className="mt-1 max-w-prose text-slate">
        Each PDF explains what the share is and how to open it. Add a few words so the person holding it knows whose it is and when to use it.
        This is printed, not encrypted. Fill it in before downloading: PDFs already saved do not change. Names come from &ldquo;Who gets it?&rdquo;
        on each share below.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block font-semibold">
          From <span className="font-normal text-slate">(your name)</span>
          <input className="field mt-1.5" value={value.from} maxLength={80} placeholder="For example: Ana Torres" onChange={(e) => onChange({ ...value, from: e.target.value })} />
          {forPdf(value.from) === null && (
            <span className="mt-1 block text-sm font-normal text-slate">The PDF cannot print some of these letters, so the cards leave a line to write the name by hand.</span>
          )}
        </label>
        <label className="block font-semibold">
          When to open it
          <textarea
            className="field mt-1.5"
            rows={3}
            value={value.when}
            maxLength={300}
            placeholder="For example: if I die, or cannot be reached for a month"
            onChange={(e) => onChange({ ...value, when: e.target.value })}
          />
          <span className="flex justify-between gap-3 text-xs font-normal text-slate">
            <span>{forPdf(value.when) === null ? 'The PDF cannot print some of these letters: the cards leave room to write it by hand.' : ''}</span>
            <span>{value.when.length} / 300</span>
          </span>
        </label>
      </div>
      <label className="mt-4 flex items-start gap-3">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-[rgb(var(--sea))]" checked={value.listHolders} onChange={(e) => onChange({ ...value, listHolders: e.target.checked })} />
        <span>
          <span className="font-semibold">List who holds the other shares on each card</span>
          <span className="block text-sm text-slate">
            Each card then names the other holders, so they can find each other when it is time. It also tells each of them, and anyone who
            finds or takes a card, whom to ask to open it without you. Leave it off if that worries you.
          </span>
        </span>
      </label>
    </div>
  );
}

function Results({ made, onReset }: { made: Made; onReset: () => void }) {
  const keys = useKeyLock(made.shares, made.qrs, (i) => `LightKPR share ${i + 1} of ${made.total}, set ${setCode(made.setId)}`);
  const { shares, qrs, keyLocked, markHandedOut } = keys;
  const [holders, setHolders] = useState<string[]>(() => made.shares.map(() => ''));
  const [card, setCard] = useState<CardText>({ from: '', when: '', listHolders: false });
  const [fileSaved, setFileSaved] = useState(!made.locked);
  const [downloadedPdf, setDownloadedPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const safe = keys.allSaved && fileSaved;
  const canLock = securityKeyAvailable();

  useLeaveGuard(!safe);


  const sheets = (indexes: number[]): ShareSheet[] =>
    indexes.map((i) => ({
      share: shares[i],
      number: i + 1,
      total: made.total,
      threshold: made.threshold,
      setId: made.setId,
      hasPassphrase: made.hasPassphrase,
      holder: holders[i].trim() || undefined,
      label: made.label || undefined,
      lockedName: made.lockedName,
      keyLocked: keyLocked[i],
      from: card.from.trim() || undefined,
      when: card.when.trim() || undefined,
      others: card.listHolders
        ? holders.map((h, j) => ({ number: j + 1, name: h.trim() || undefined, key: keyLocked[j] })).filter((o) => o.number !== i + 1)
        : undefined,
    }));

  const download = async (indexes: number[]) => {
    setError(null);
    try {
      const texts = indexes.map((i) => shares[i]);
      const { sharesPdf } = await import('../lib/pdf');
      const pdf = await sharesPdf(sheets(indexes));
      const name =
        indexes.length === 1
          ? `lightkpr-share-${indexes[0] + 1}-of-${made.total}${holders[indexes[0]].trim() ? '-' + holders[indexes[0]].trim().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40).replace(/-+$/, '') : ''}.pdf`
          : `lightkpr-all-${made.total}-shares.pdf`;
      saveFile(pdf, name, 'application/pdf');
      setDownloadedPdf(true);
      markHandedOut(indexes, texts);
    } catch {
      setError('The PDF could not be made. Copy the share codes instead; they work just as well.');
    }
  };

  const downloadSummary = async () => {
    setError(null);
    try {
      const { summaryPdf } = await import('../lib/pdf');
      const pdf = await summaryPdf({
        setId: made.setId,
        total: made.total,
        threshold: made.threshold,
        hasPassphrase: made.hasPassphrase,
        label: made.label || undefined,
        holders: holders.map((h, i) => (keyLocked[i] ? (h.trim() ? `${forPdf(h.trim()) ?? '________ (write the name by hand)'} (security key)` : 'A security key') : h.trim() || undefined)),
        lockedName: made.lockedName,
      });
      saveFile(pdf, `lightkpr-${setCode(made.setId)}-who-holds-what.pdf`, 'application/pdf');
    } catch {
      setError('The summary could not be made.');
    }
  };

  const downloadReminder = () => {
    const ics = reminderIcs({
      title: `Check the LightKPR shares (set ${setCode(made.setId)})`,
      description: `Once a year: ask the ${made.total} share holders (set ${setCode(made.setId)}; the summary page you downloaded, lightkpr-${setCode(made.setId)}-who-holds-what.pdf, lists them) whether they still have their share and know what it is for. Each can check theirs at ${SITE}/restore, where one share alone opens nothing. If what is inside has changed, make new shares and collect the old ones.`,
      start: nextYear(),
      rule: 'FREQ=YEARLY',
    });
    saveFile(ics, `lightkpr-${setCode(made.setId)}-yearly-check.ics`, 'text/calendar');
  };

  const lock = async (i: number) => {
    setError(null);
    // Cards saved earlier that list the holders do not show this share as locked.
    if ((await keys.lock(i)) && card.listHolders && downloadedPdf) {
      setError('Cards downloaded before this lock list the holders without it. Download those cards again and delete the old files.');
    }
  };

  const saveLocked = () => {
    saveFile(made.locked!, made.lockedName!, 'application/octet-stream');
    setFileSaved(true);
  };

  const reset = () => {
    if (!safe && !window.confirm('Not every share has been saved yet. Start over and lose these shares?')) return;
    onReset();
  };

  return (
    <section aria-labelledby="ready" className="mx-auto max-w-6xl px-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="ready" className="text-4xl font-extrabold sm:text-5xl">
            Your {made.total} shares are ready
          </h2>
          <p className="mt-3 max-w-prose text-lg text-slate">
            Any {made.threshold} of them open the secret{made.locked ? ', together with the locked file' : ''}
            {made.hasPassphrase ? ' and the passphrase' : ''}. They all carry the same pattern, <SetPattern setId={made.setId} />, so people can
            tell they belong together.
          </p>
          <p className="mt-3 flex items-start gap-2 text-sea" role="status">
            <Tick />
            <span>
              Checked: each share was read back, and {made.checked === 1 ? 'a group' : `${made.checked} groups`} of {made.threshold} opened the
              secret{made.total > made.threshold ? ', with every share taking part' : ''}.
            </span>
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <button type="button" className="btn-quiet whitespace-nowrap" onClick={reset}>
            Start over
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-alert/10 px-4 py-3 text-alert">
          {error}
        </p>
      )}

      {made.locked && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-lamp bg-card p-6">
          <div className="max-w-prose">
            <h3 className="text-2xl font-extrabold">First, save the locked file</h3>
            <p className="mt-1 text-slate">
              <span className="font-mono text-sm text-ink">{made.lockedName}</span> ({formatSize(made.locked.length)}) is your file, encrypted.
              The shares are its key: without the file they open nothing, and without enough shares the file is unreadable. Keep copies in more
              than one place (a USB stick, cloud storage, or one for each share holder). If every copy is lost, the secret is lost.
            </p>
          </div>
          <button type="button" className="btn-primary whitespace-nowrap" onClick={saveLocked}>
            {fileSaved ? 'Saved. Save another copy' : 'Save the locked file'}
          </button>
        </div>
      )}

      <CardFields value={card} onChange={setCard} />

      {canLock && (
        <p className="mt-6 max-w-prose text-slate">
          <strong className="text-ink">A security key can be one of the holders.</strong> Lock a share with a YubiKey or similar key, and that share
          opens only with that key and its PIN. Use a different key for each share you lock. For example, with 2 needed: whoever has your key and
          its PIN plus one friend, or the two friends together.{' '}
          <Link to="/how-it-works#security-keys">How it works, and its limits</Link>.
        </p>
      )}

      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shares.map((share, i) => (
          <ShareTicket
            key={i}
            setId={made.setId}
            total={made.total}
            index={i}
            share={share}
            qr={qrs[i]}
            keyLocked={keyLocked[i]}
            delay={i * 70}
            holder={holders[i]}
            onHolder={(v) => setHolders((h) => h.map((x, j) => (j === i ? v : x)))}
            onCopied={() => {
                      markHandedOut([i]);
            }}
            onDownload={() => download([i])}
            onLock={canLock && !keyLocked[i] && keys.locking === null ? () => void lock(i) : null}
            busy={keys.locking === i}
            status={
              <KeyLockStatus
                waiting={keys.locking === i}
                note={keys.notes[i]}
                error={keys.error?.at === i ? keys.error.text : null}
                onStop={keys.stop}
              />
            }
          />
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap items-start gap-x-8 gap-y-4 rounded-3xl border border-fog bg-card p-6">
        <div className="min-w-[14rem] flex-1">
          <button type="button" className="btn-quiet" disabled={keys.locking !== null} onClick={() => download(shares.map((_, i) => i))}>
            Download all shares as one PDF
          </button>
          <p className="mt-2 text-sm text-slate">
            Handy for printing, but that one file holds every share: enough to open the secret. Print it, then delete it.
          </p>
        </div>
        <div className="min-w-[14rem] flex-1">
          <button type="button" className="btn-quiet" onClick={downloadSummary}>
            Download a summary for yourself
          </button>
          <p className="mt-2 text-sm text-slate">One page listing who holds which share (from the names above). It contains no share.</p>
        </div>
        <div className="min-w-[14rem] flex-1">
          <button type="button" className="btn-quiet" onClick={downloadReminder}>
            Add a yearly check to your calendar
          </button>
          <p className="mt-2 text-sm text-slate">
            A calendar file: once a year, ask your people if they still have their share. It contains no share.
          </p>
        </div>
      </div>

      {downloadedPdf && (
        <p role="status" className="mt-4 rounded-xl bg-lamp/20 px-4 py-3">
          <strong>The PDFs are now in your downloads.</strong> Once they are printed or handed over, delete them and empty the bin. Several shares
          left together on one device defeat the point of splitting.
        </p>
      )}

      <div className="night mt-10 rounded-3xl px-6 py-7 sm:px-8">
        <h3 className="text-2xl font-extrabold">Before you close this tab</h3>
        <ul className="mt-4 grid gap-3 text-[1.02rem] sm:grid-cols-2">
          <li>Give each person one share. Keep them apart, and do not keep a full set yourself.</li>
          <li>Tell them what it is, and when it should be opened. The card helps, but say it in person too.</li>
          {made.locked && <li>Make sure the locked file is kept somewhere the share holders can get to when the time comes.</li>}
          {keyLocked.some(Boolean) && (
            <li>
              Opening a locked share takes the key, its paper and the key&rsquo;s PIN: make sure someone will find all three. A lost key, or a key
              reset after too many wrong PINs, is a lost share.
            </li>
          )}
          <li>Delete any downloaded PDFs once printed. If you copied share codes, clear your clipboard history too.</li>
          <li>
            Want to see it work? <Link to="/restore" target="_blank" className="text-[#F4B942]">Open the secret</Link> with {made.threshold} of the
            shares.
          </li>
          <li>Closing this tab erases everything here. LightKPR keeps no copy, so it cannot recover anything for you.</li>
        </ul>
      </div>
    </section>
  );
}

function Tick() {
  return (
    <svg viewBox="0 0 20 20" className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true">
      <circle cx="10" cy="10" r="9" fill="currentColor" opacity="0.15" />
      <path d="M6 10.5l2.7 2.7L14.5 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The careful way to use it, with live state: is the network off? */
function SafeUse() {
  const online = useOnline();
  const id = useId();
  const steps = STANDALONE
    ? ['Disconnect this computer from the internet.', 'Make the shares and print them.', 'Delete the downloaded PDFs, close this file, then reconnect.']
    : [
        'Let this page finish loading. After that it needs no network.',
        'Turn off wifi, or switch on airplane mode.',
        'Make the shares, print them, and delete the downloaded PDFs.',
        'Close this tab, then reconnect.',
      ];
  return (
    <aside aria-labelledby={id} className="mt-8 rounded-2xl border border-fog p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="font-sans text-base font-bold">
          The careful way to use it
        </h2>
        <span className={`rounded-full px-2.5 py-0.5 text-sm ${online ? 'bg-fog/70 text-slate' : 'bg-sea/15 font-semibold text-sea'}`}>
          {online ? 'You are online' : 'You are offline'}
        </span>
      </div>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-slate marker:text-slate">
        {steps.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-slate">
        Offline, nothing can be sent even by mistake. It does not protect against malware already on the device, so use one you trust.{' '}
        {!STANDALONE && (
          <>
            You can also <a href={siteUrl('/how-it-works#offline')}>download LightKPR as a single file</a> and use it on a computer that never goes
            online.
          </>
        )}
      </p>
    </aside>
  );
}

function Honest() {
  const good = [
    ['Nothing to trust but paper', 'No account, no server, no company that has to exist in ten years. The shares are the whole system.'],
    ['One share reveals nothing', 'A lost or stolen share is harmless while fewer than the needed number are together.'],
    ['Losing some is fine', 'With 2 needed out of 3, any one share can be lost or destroyed.'],
    ['Tampering is caught', 'A typo, a damaged share or a share from another secret is spotted instead of giving a wrong result.'],
    ['Works without the internet', 'Once loaded, it runs offline. You can also download it as one file and keep it.'],
    ['Safe against quantum computers', 'It uses no public-key cryptography, the kind quantum computers threaten.'],
  ];
  const bad = [
    ['Nothing happens on its own', 'There is no timer or check-in. Your people must know the shares exist and decide together when to open them.'],
    ['Enough people can open it without you', 'Any group with the needed number of shares can read it whenever they like. A passphrase helps against that.'],
    ['Lose too many and it is gone', 'Nobody can recover it: not you, not LightKPR. Choose the numbers with that in mind.'],
    ['You trust this page and your device', 'Malware on the device could see the secret. Use a device you trust, offline if you can.'],
    ['A locked file must survive too', 'When you split a file, the shares are only its key. Keep copies of the locked file.'],
  ];
  const Item = ({ title, text }: { title: string; text: string }) => (
    <li>
      <h4 className="font-sans text-[1.05rem] font-bold">{title}</h4>
      <p className="mt-0.5 text-slate">{text}</p>
    </li>
  );
  return (
    <section aria-labelledby="honest" className="mx-auto mt-24 max-w-6xl px-5">
      <h2 id="honest" className="max-w-2xl text-3xl font-extrabold sm:text-4xl">
        What it does well, and where it falls short
      </h2>
      <div className="mt-8 grid gap-10 md:grid-cols-2">
        <div>
          <h3 className="flex items-center gap-2 text-xl font-semibold">
            <span className="h-3 w-3 rounded-full bg-lamp" aria-hidden="true" /> Good at
          </h3>
          <ul className="mt-4 space-y-5">{good.map(([t, x]) => <Item key={t} title={t} text={x} />)}</ul>
        </div>
        <div>
          <h3 className="flex items-center gap-2 text-xl font-semibold">
            <span className="h-3 w-3 rounded-full border-2 border-slate" aria-hidden="true" /> Falls short
          </h3>
          <ul className="mt-4 space-y-5">{bad.map(([t, x]) => <Item key={t} title={t} text={x} />)}</ul>
        </div>
      </div>
      <p className="mt-10">
        <Link to="/how-it-works">How it works, and the details for the technically curious</Link>. Free to use, with no warranty:{' '}
        <Link to="/terms">terms and privacy</Link>.
      </p>
    </section>
  );
}

export function Make() {
  useTitle('');
  const [made, setMade] = useState<Made | null>(null);
  const key = useMemo(() => (made ? made.setId : 'composer'), [made]);

  useEffect(() => {
    if (made) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [made]);

  if (made) {
    return (
      <div key={key} className="pt-6">
        <Results made={made} onReset={() => setMade(null)} />
        <Honest />
      </div>
    );
  }

  return (
    <div key={key}>
      <section className="mx-auto grid max-w-6xl items-start gap-10 px-5 pt-6 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:pt-14">
        <div className="lg:sticky lg:top-10">
          <h1 className="text-[2.6rem] font-extrabold leading-[1.02] sm:text-6xl">Split a secret between people you trust.</h1>
          <p className="mt-6 max-w-prose text-xl leading-relaxed text-slate">
            Write a password, a recovery phrase or a letter. LightKPR turns it into shares for the people you choose. One share on its own reveals
            nothing; enough of them together open it.
          </p>
          <p className="mt-4 max-w-prose leading-relaxed text-slate">
            It all happens in this browser tab: no account, and nothing is sent anywhere. Print the shares or send them as text. You can split a
            file too.
          </p>
          <p className="mt-6">
            Holding shares already? <Link to="/restore">Open a secret</Link>
          </p>
          <div className="hidden lg:block">
            <SafeUse />
          </div>
        </div>
        <div>
          <Composer onMade={setMade} />
          {/* On phones the tool comes first. */}
          <div className="lg:hidden">
            <SafeUse />
          </div>
        </div>
      </section>
      <Honest />
    </div>
  );
}
