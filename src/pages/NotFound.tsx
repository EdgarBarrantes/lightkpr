import { Link } from 'react-router-dom';
import { useTitle } from '../lib/useTitle';
import { BREAKGLASS } from '../lib/brand';

export function NotFound() {
  useTitle('Page not found');
  return (
    <div className="mx-auto max-w-3xl px-5 pt-16">
      <h1 className="text-5xl font-extrabold">Nothing here</h1>
      <p className="mt-4 text-lg text-slate">
        This page does not exist. You may want to <Link to="/">{BREAKGLASS ? 'make kits' : 'split a secret'}</Link> or{' '}
        <Link to="/restore">open {BREAKGLASS ? 'a kit' : 'one'}</Link>.
      </p>
    </div>
  );
}
