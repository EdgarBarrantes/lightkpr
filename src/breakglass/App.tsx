import { Link, NavLink, Outlet, Route, RouterProvider, createBrowserRouter, createRoutesFromElements } from 'react-router-dom';
import { Kit } from './Kit';
import { Open } from '../pages/Open';
import { NotFound } from '../pages/NotFound';
import { KOFI, REPO, SITE } from '../lib/env';
import { useOnline } from '../lib/useOnline';
import { OfflineLink } from '../components/OfflineDownload';

const nav = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap no-underline border-b py-1 ${isActive ? 'border-lamp text-ink' : 'border-transparent text-slate hover:text-ink'}`;

function Glass() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <rect x="4" y="4" width="24" height="24" fill="rgb(var(--alert))" />
      <rect x="8" y="8" width="16" height="16" fill="rgb(var(--paper))" />
      <path d="M16 8l-2 6 4 2-3 8M14 14l-6 1M18 16l6-3" stroke="rgb(var(--ink))" strokeWidth="1.3" fill="none" strokeLinejoin="round" />
    </svg>
  );
}

function Layout() {
  const online = useOnline();
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-card focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 border-b border-fog py-5 sm:px-5">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-display text-[1.3rem] font-medium sm:text-[1.45rem] tracking-[-0.01em] text-ink no-underline">
          <Glass />
          <span>
            Break Glass <span className="block font-sans text-xs font-normal tracking-normal text-slate sm:inline sm:text-sm">by LightKPR</span>
          </span>
        </Link>
        <nav className="flex items-center gap-3.5 text-sm sm:gap-7 sm:text-[0.95rem]">
          {!online && <span className="mr-1 hidden border border-sea/50 px-2 py-0.5 text-xs font-medium text-sea sm:inline">Offline</span>}
          <NavLink to="/" end className={nav}>
            Make kits
          </NavLink>
          <NavLink to="/restore" className={nav}>
            Open a kit
          </NavLink>
        </nav>
      </header>
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="mx-auto mt-24 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-fog px-5 py-8 text-sm text-slate">
        <p>
          Built on <a href={SITE}>LightKPR</a>: the same shares and the same code. <a href={`${SITE}/how-it-works`}>How it works</a>.
        </p>
        <p className="flex flex-wrap gap-x-4">
          <OfflineLink />
          <a href={KOFI}>Support its upkeep</a>
          <a href={`${SITE}/terms`}>Terms and privacy</a>
          <span>
            Free and open source (MIT) on <a href={REPO}>GitHub</a>
          </span>
        </p>
      </footer>
    </div>
  );
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<Layout />}>
      <Route index element={<Kit />} />
      <Route path="restore" element={<Open />} />
      <Route path="*" element={<NotFound />} />
    </Route>
  )
);

export function App() {
  return <RouterProvider router={router} />;
}
