import { useEffect } from 'react';
import { useBlocker } from 'react-router-dom';

const ASK = 'Not every share has been saved yet. Leave and lose them?';

/**
 * While `active` (shares on screen that were not all saved), in-app navigation of any kind, links or
 * Back and Forward by any number of steps, asks first; the router puts the address back if the answer
 * is no. Leaving the site or closing the tab is left to the browser's own prompt (beforeunload), so
 * there is only ever one question.
 */
export function useLeaveGuard(active: boolean) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => active && (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search)
  );
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm(ASK)) blocker.proceed();
    else blocker.reset();
  }, [blocker]);
  useEffect(() => {
    if (!active) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [active]);
}
