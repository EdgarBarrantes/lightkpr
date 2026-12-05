import { useEffect, useRef, useState } from 'react';
import { ShareError } from '../crypto/shares';
import { shareQr } from './qr';
import { lockWithSecurityKey } from './securitykey';

/**
 * The shares on a results page, some of which may get locked with security keys. Tracks which
 * were already handed out unlocked (downloaded, copied), so the user is told to delete that copy.
 * What happens to a share (waiting, error, what to remember) is kept per share, to show on its ticket.
 */
export function useKeyLock(initial: string[], initialQrs: (string | null)[], nameFor: (i: number) => string) {
  const [shares, setShares] = useState(initial);
  const sharesRef = useRef(shares);
  sharesRef.current = shares;
  const [qrs, setQrs] = useState(initialQrs);
  const [keyLocked, setKeyLocked] = useState<boolean[]>(() => initial.map(() => false));
  const [handedOut, setHandedOut] = useState<boolean[]>(() => initial.map(() => false));
  const handedOutRef = useRef(handedOut);
  handedOutRef.current = handedOut;
  /** Whether each share's current text has been downloaded or copied (a lock makes it new again). */
  const [savedNow, setSavedNow] = useState<boolean[]>(() => initial.map(() => false));
  const [notes, setNotes] = useState<(string | null)[]>(() => initial.map(() => null));
  const [locking, setLocking] = useState<number | null>(null);
  const [error, setError] = useState<{ at: number; text: string } | null>(null);
  const used = useRef<Uint8Array[]>([]);
  const abort = useRef<AbortController | null>(null);

  // Leaving the page stops a pending request, so the browser's key prompt does not linger.
  useEffect(() => () => abort.current?.abort(), []);

  /**
   * `texts` are the share texts that were actually saved (a PDF takes a moment): a share locked in the
   * meantime is not the one saved, so it does not count.
   */
  const markHandedOut = (indexes: number[], texts?: string[]) => {
    const ok = indexes.filter((i, k) => !texts || sharesRef.current[i] === texts[k]);
    setHandedOut((h) => h.map((x, i) => x || indexes.includes(i)));
    setSavedNow((h) => h.map((x, i) => x || ok.includes(i)));
  };

  /** Returns true when the share was locked. */
  const lock = async (i: number): Promise<boolean> => {
    if (abort.current) return false; // one key request at a time
    const controller = new AbortController();
    abort.current = controller;
    setError(null);
    setLocking(i);
    try {
      const { sealed, credentialId } = await lockWithSecurityKey(shares[i], nameFor(i), used.current, controller.signal);
      used.current.push(credentialId);
      const qr = await shareQr(sealed);
      setShares((s) => s.map((x, j) => (j === i ? sealed : x)));
      setQrs((q) => q.map((x, j) => (j === i ? qr : x)));
      setKeyLocked((k) => k.map((x, j) => (j === i ? true : x)));
      setSavedNow((k) => k.map((x, j) => (j === i ? false : x)));
      const label = `Put a label on the key: "${nameFor(i)}", so it is not mixed up with another key.`;
      setNotes((n) =>
        n.map((x, j) =>
          j !== i
            ? x
            : handedOutRef.current[i]
              ? `Locked. You had already saved or copied this share unlocked: delete that copy, or the lock does nothing. ${label}`
              : `Locked. If you copied, printed, photographed or took a screenshot of it earlier, delete that copy. ${label}`
        )
      );
      return true;
    } catch (err) {
      setError({ at: i, text: err instanceof ShareError ? err.message : 'The share could not be locked with the security key.' });
      return false;
    } finally {
      if (abort.current === controller) abort.current = null;
      setLocking(null);
    }
  };

  const stop = () => abort.current?.abort();

  const allSaved = savedNow.every(Boolean);
  return { shares, qrs, keyLocked, handedOut, allSaved, markHandedOut, notes, locking, error, setError, lock, stop };
}
