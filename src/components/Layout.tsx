import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { COMMIT, KOFI, REPO, STANDALONE } from '../lib/env';
import { useOnline } from '../lib/useOnline';
import { OfflineLink } from './OfflineDownload';

const nav = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap no-underline border-b py-1 ${isActive ? 'border-lamp text-ink' : 'border-transparent text-slate hover:text-ink'}`;

function Lamp() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <path d="M16 3l3 3v3h-6V6z" fill="rgb(var(--ink))" />
      <rect x="12" y="9" width="8" height="5" rx="1" fill="rgb(var(--lamp))" />
      <path d="M12.5 14h7l2 15h-11z" fill="rgb(var(--ink))" />
      <path d="M11.8 19h8.4M11.2 24h9.6" stroke="rgb(var(--paper))" strokeWidth="1.6" />
      <path d="M21 11.5l9-3v6zM11 11.5l-9-3v6z" fill="rgb(var(--lamp))" opacity="0.55" />
    </svg>
  );
}

export function Layout() {
  const online = useOnline();
  const { pathname, hash } = useLocation();
  // Sections are drawn after the page loads, so the browser cannot jump to #section by itself.
  useEffect(() => {
    if (/^#[a-z-]+$/.test(hash)) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [pathname, hash]);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-card focus:px-3 focus:py-2">
        Skip to content
      </a>
      {STANDALONE && (
        <p className="bg-ink px-4 py-2 text-center text-sm text-paper">
          Downloaded copy of LightKPR (version {COMMIT}), running from a file on this device. It cannot contact any server.
        </p>
      )}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 border-b border-fog py-5 sm:px-5">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-display text-[1.3rem] font-medium sm:text-[1.45rem] tracking-[-0.01em] text-ink no-underline">
          <Lamp />
          LightKPR
        </Link>
        <nav className="flex items-center gap-3.5 text-sm sm:gap-7 sm:text-[0.95rem]">
          {!online && (
            <span className="mr-1 hidden border border-sea/50 px-2 py-0.5 text-xs font-medium text-sea sm:inline" title="Nothing can be sent while you are disconnected">
              Offline
            </span>
          )}
          <NavLink to="/" end className={nav}>
            Split
          </NavLink>
          <NavLink to="/restore" className={nav}>
            Open
          </NavLink>
          <NavLink to="/how-it-works" className={nav}>
            How it works
          </NavLink>
        </nav>
      </header>
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="mx-auto mt-24 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-fog px-5 py-8 text-sm text-slate">
        <p>Everything happens in your browser. No accounts, no tracking, nothing sent anywhere.</p>
        <p className="flex flex-wrap gap-x-4">
          <OfflineLink />
          <a href={KOFI}>Keep the light on</a>
          {!STANDALONE && <a href="https://breakglass.lightkpr.com/">For teams: Break Glass</a>}
          <Link to="/terms">Terms and privacy</Link>
          <span>
            Free and open source (MIT) on <a href={REPO}>GitHub</a>
          </span>
        </p>
      </footer>
    </div>
  );
}
