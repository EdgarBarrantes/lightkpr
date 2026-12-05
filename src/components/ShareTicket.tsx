import { useState, type ReactNode } from 'react';
import { SetPattern } from './SetPattern';
import { forPdf } from '../lib/format';

export function ShareTicket({ setId, total, index, share, qr, keyLocked, holder, holderPlaceholder, onHolder, onCopied, onDownload, onLock, delay, busy = false, status }: {
  setId: string;
  total: number;
  index: number;
  holderPlaceholder?: string;
  share: string;
  qr: string | null;
  keyLocked: boolean;
  holder: string;
  onHolder: (v: string) => void;
  onCopied: () => void;
  onDownload: () => void;
  onLock: (() => void) | null;
  delay: number;
  /** True while a security key is locking this share: its old, unlocked text must not be saved now. */
  busy?: boolean;
  status?: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const [big, setBig] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(share);
    setCopied(true);
    onCopied();
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <li
      className="ticket deal flex flex-col p-5 pl-7"
      style={{ animationDelay: `${delay}ms` }}
      onCopy={() => {
        // Only copying the whole share code counts as saving it, not a fragment or the holder's name.
        const sel = window.getSelection()?.toString().replace(/\s/g, '') ?? '';
        if (sel.includes(share)) onCopied();
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-2xl font-extrabold">
          Share {index + 1}
          <span className="font-semibold text-slate"> of {total}</span>
        </h3>
        <SetPattern setId={setId} showCode={false} />
      </div>
      {keyLocked && (
        <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-sea">
          <KeyIcon /> Locked with a security key
        </p>
      )}
      <label className="mt-3 block text-sm text-slate">
        {keyLocked ? 'Who keeps the key and this paper?' : 'Who gets it?'}
        <input
          className="field mt-1 py-2"
          placeholder={keyLocked ? 'Name (optional)' : (holderPlaceholder ?? 'Name (optional, printed on the PDF)')}
          value={holder}
          maxLength={80}
          onChange={(e) => onHolder(e.target.value)}
        />
      </label>
      {forPdf(holder) === null && (
        <p className="mt-1 text-xs text-slate">The PDF cannot print some of these letters: every card that names this person leaves a line to write the name by hand.</p>
      )}
      <div className="mt-4 flex flex-1 flex-wrap items-center gap-4">
        {qr ? (
          <button type="button" className="print:hidden shrink-0" onClick={() => setBig((b) => !b)} aria-label={big ? 'Show the QR code small' : 'Show the QR code larger, to scan from the screen'}>
            <img src={qr} alt={`QR code for share ${index + 1}`} className={`rounded-lg border border-fog bg-white p-1 ${big ? 'w-[min(80vw,420px)]' : 'h-28 w-28'}`} />
          </button>
        ) : (
          <span className="flex h-28 w-28 items-center justify-center rounded-lg border border-dashed border-fog p-2 text-center text-xs text-slate">
            Text only: too long for a QR code
          </span>
        )}
        <code className={`print:hidden line-clamp-5 min-w-0 flex-1 break-all font-mono text-[0.7rem] leading-snug text-slate ${busy ? "select-none blur-sm" : "select-all"}`}>{share}</code>
      </div>
      <div className="mt-4 flex gap-2">
        <button type="button" className="btn-quiet flex-1 px-3 py-2 text-sm" onClick={onDownload} disabled={busy}>
          Download PDF
        </button>
        <button type="button" className="btn-quiet flex-1 px-3 py-2 text-sm" onClick={copy} disabled={busy}>
          {copied ? 'Copied' : 'Copy code'}
        </button>
      </div>
      {onLock && (
        <button type="button" className="mt-2 flex min-h-[44px] items-center justify-center gap-2 rounded-full px-3 py-2 text-sm text-sea hover:bg-sea/10" onClick={onLock}>
          <KeyIcon /> Lock this share with a security key
        </button>
      )}
      {status}
    </li>
  );
}

export function KeyIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <rect x="6" y="2" width="8" height="11" rx="2" />
      <path d="M8.5 13v3.5a1.5 1.5 0 003 0V13" />
      <circle cx="10" cy="6.5" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}


/** What happens on one share while a key is used, and what to remember afterwards. Shown on its ticket. */
export function KeyLockStatus({ waiting, note, error, onStop, kit = false }: { waiting: boolean; note: string | null; error: string | null; onStop: () => void; kit?: boolean }) {
  return (
    <div aria-live="polite">
      {waiting && (
        <div role="status" className="mt-3 rounded-xl bg-sea/10 px-3 py-3 text-sm text-sea">
          <p>
            Follow your browser: insert the security key, enter its PIN and touch it. It asks twice: once to register the key, once to lock this
            share{kit ? ' of the kit' : ''}. If the key has no PIN yet, the browser asks you to choose one: remember it, because it will be needed to open
            this share.
          </p>
          <button type="button" className="btn-quiet mt-2 px-4 py-2 text-sm" onClick={onStop}>
            Stop waiting
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-alert/10 px-3 py-2 text-sm text-alert">
          {error}
        </p>
      )}
      {note && <p className="mt-3 rounded-xl bg-lamp/20 px-3 py-2 text-sm">{note}</p>}
    </div>
  );
}
