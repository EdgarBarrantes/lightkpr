import { OFFLINE_BYTES, OFFLINE_URL, STANDALONE } from '../lib/env';
import { BREAKGLASS } from '../lib/brand';

const size = OFFLINE_BYTES ? ` (${(OFFLINE_BYTES / 1024 / 1024).toFixed(1)} MB)` : '';

function DownloadIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square">
      <path d="M10 3v10M5.5 8.5L10 13l4.5-4.5M4 16.5h12" />
    </svg>
  );
}

/** One click to save the whole tool as a single HTML file that works without internet. Hidden in that file itself. */
export function OfflineDownload({ className = '' }: { className?: string }) {
  if (STANDALONE) return null;
  return (
    <div className={className}>
      <a href={OFFLINE_URL} download="lightkpr-offline.html" className="btn-quiet">
        <DownloadIcon /> Download for offline use
      </a>
      <p className="mt-2 max-w-prose text-sm text-slate">
        The whole tool as one file{size}. It opens in any browser with no internet, and never contacts a server. Keep a copy with the{' '}
        {BREAKGLASS ? 'kits' : 'shares'}, on a USB stick or a computer that stays offline.
        {BREAKGLASS && ' It opens these kits too, except shares locked with a security key, which need the website.'}
      </p>
    </div>
  );
}

/** The same download as a plain footer link. */
export function OfflineLink() {
  if (STANDALONE) return null;
  return (
    <a href={OFFLINE_URL} download="lightkpr-offline.html">
      Offline copy{size}
    </a>
  );
}
