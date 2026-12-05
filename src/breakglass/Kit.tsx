import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MAX_SHARES, MIN_SHARES, ShareError, checkShares, createShares, messageBytes, parseShare } from '../crypto/shares';
import { People } from '../components/People';
import { SetPattern } from '../components/SetPattern';
import { KeyLockStatus, ShareTicket } from '../components/ShareTicket';
import { Stepper } from '../components/Stepper';
import { saveFile } from '../lib/download';
import { reminderIcs } from '../lib/ics';
import { setCode } from '../lib/pattern';
import { QR_TEXT_LIMIT, shareQr } from '../lib/qr';
import { securityKeyAvailable } from '../lib/securitykey';
import { useLeaveGuard } from '../lib/unsaved';
import { useKeyLock } from '../lib/useKeyLock';
import { useTitle } from '../lib/useTitle';
import type { ShareSheet } from '../lib/pdf';
import type { Kit as KitInfo } from './pdf';

interface Item {
  name: string;
  details: string;
}
interface Holder {
  name: string;
  role: string;
  contact: string;
}

const DEFAULT_WHEN =
  'Only when normal access is lost and cannot be restored in time: the account owner cannot be reached, single sign-on is down, or an admin account is locked out during an incident.';
const DEFAULT_BEFORE = 'Tell the team in the incident channel, or call the CEO, before opening the kit: say who is opening it and why.';
const DEFAULT_AFTER =
  'Write down who opened the kit, when and why, on the use log, and tell the whole team. Change every credential that was used or seen. Make a new kit and destroy the old shares.';
const DEFAULT_LEAVING =
  'When a holder leaves the company, change the credentials in the kit and make a new one. Collecting their share is not enough: it may have been copied.';

/** Invisible formatting characters (such as right-to-left overrides) are dropped from printed fields. */
const clean = (s: string) => s.replace(/\p{Cf}/gu, '');

const inMonths = (n: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  return d.toISOString().slice(0, 10);
};

/** The secret: every item, plus the rule that matters at the moment it is opened. */
function kitText(team: string, items: Item[], after: string): string {
  const body = items
    .filter((i) => i.name.trim() || i.details.trim())
    .map((i) => `== ${i.name.trim() || 'Untitled'} ==\n${i.details.trim()}`)
    .join('\n\n');
  return `Break-glass kit: ${team.trim() || 'our team'}\nMade ${new Date().toISOString().slice(0, 10)}\n\n${body}\n\nAfter use: ${after.trim() || 'change every credential above, then make a new kit.'}`;
}

interface Made {
  shares: string[];
  qrs: (string | null)[];
  setId: string;
  threshold: number;
  checked: number;
  kit: Omit<KitInfo, 'holders'>;
  holders: Holder[];
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="font-semibold">{label}</span>
      {hint && <span className="block text-sm text-slate">{hint}</span>}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

const rows = (text: string) => Math.max(3, Math.min(10, Math.ceil(text.length / 70) + text.split('\n').length));
/**
 * Item names are printed in every kit and the team procedure, so anything that looks like a login is
 * flagged: an email, "pw: ...", key prefixes, or a long word mixing letters with digits or symbols.
 * Plain names such as "Password manager admin" or "Root CA private key" pass.
 */
const looksLikeLogin = (name: string) =>
  /@|\b(pass(word)?|pw|pwd|pin|token)\s*[:=]|\b(pw|pwd)\b|=|\b(AKIA|ASIA|ghp_|gho_|github_pat_|glpat-|sk-|xox[bp]-)/i.test(name) ||
  name.split(/[\s/.:]+/).some((w) => (w.length >= 8 && /[A-Za-z]/.test(w) && /[0-9]/.test(w)) || (w.length >= 12 && /[A-Za-z]/.test(w) && /[^A-Za-z0-9-]/.test(w))) ||
  /\S+\s+\/\s+\S*[0-9!$%&*#]\S*/.test(name) ||
  /\b[A-Za-z0-9+/=_-]{24,}\b/.test(name);
const SET_CODE = /^[0-9A-F]{4}-[0-9A-F]{4}$/;

function Maker({ onMade }: { onMade: (m: Made) => void }) {
  const [team, setTeam] = useState('');
  const [items, setItems] = useState<Item[]>([
    { name: '', details: '' },
    { name: '', details: '' },
  ]);
  const [holders, setHolders] = useState<Holder[]>(() => Array.from({ length: 3 }, () => ({ name: '', role: '', contact: '' })));
  const [threshold, setThreshold] = useState(2);
  const [when, setWhen] = useState(DEFAULT_WHEN);
  const [before, setBefore] = useState(DEFAULT_BEFORE);
  const [after, setAfter] = useState(DEFAULT_AFTER);
  const [leaving, setLeaving] = useState(DEFAULT_LEAVING);
  const [replaces, setReplaces] = useState('');
  const [drill, setDrill] = useState(inMonths(6));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const text = kitText(team, items, after);
  const bytes = messageBytes(text);
  const hasSecret = items.some((i) => i.details.trim());
  // Above the QR limit, holders would have to type thousands of characters from paper: not usable in an emergency.
  const tooLong = bytes > QR_TEXT_LIMIT;
  const total = holders.length;

  const setHolderCount = (n: number) => {
    setHolders((h) => (n > h.length ? [...h, ...Array.from({ length: n - h.length }, () => ({ name: '', role: '', contact: '' }))] : h.slice(0, n)));
    if (threshold > n) setThreshold(n);
  };
  const setHolder = (i: number, patch: Partial<Holder>) => setHolders((hs) => hs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const setItem = (i: number, patch: Partial<Item>) => setItems((it) => it.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const make = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const shares = await createShares(text, { total, threshold });
      let checked: number;
      try {
        checked = await checkShares(shares, undefined);
      } catch {
        throw new ShareError('The new shares did not pass their check, so they are not shown. Nothing was saved or sent. Please try again.');
      }
      const first = await parseShare(shares[0]);
      const qrs = await Promise.all(shares.map(shareQr));
      setItems(items.map((i) => ({ name: i.name, details: '' })));
      onMade({
        shares,
        qrs,
        setId: first.setId,
        threshold,
        checked,
        holders: holders.map((h) => ({ name: clean(h.name.trim()), role: clean(h.role.trim()), contact: clean(h.contact.trim()) })),
        kit: {
          team: clean(team.trim()) || 'Our team',
          setId: first.setId,
          total,
          threshold,
          items: items.map((i) => clean(i.name.trim())).filter(Boolean),
          when: clean(when.trim()),
          before: clean(before.trim()),
          after: clean(after.trim()),
          leaving: clean(leaving.trim()),
          replaces: SET_CODE.test(replaces.trim()) ? replaces.trim() : '',
          made: new Date().toISOString().slice(0, 10),
          drillDate: drill,
          drill: `Every year from ${drill}: tell the team first (logging in to some accounts sets off alerts), then ${threshold} holders open the kit together and check that every credential still works. Everything seen in a practice run counts as seen: change it afterwards, as after a real use, and make a new kit. If that is too costly, at least check that ${threshold} holders can be reached and that their shares still read at /restore, without opening the kit. In between, each holder checks that their own share still reads: one share alone opens nothing.`,
          site: location.origin.startsWith('http') ? location.origin : 'https://breakglass.lightkpr.com',
        },
      });
    } catch (err) {
      setError(err instanceof ShareError ? err.message : 'Something went wrong while making the kit. Nothing was saved or sent.');
    } finally {
      setBusy(false);
    }
  };

  const missing = !hasSecret
    ? 'Add the login details of at least one account to make the kits.'
    : !drill
      ? 'Choose a date for the first practice run.'
      : replaces && !SET_CODE.test(replaces)
        ? 'The code of the kit this one replaces is not complete (it looks like 3FA2-91C0).'
        : null;

  return (
    <form onSubmit={make} translate="no" className="space-y-8 rounded-3xl border border-fog bg-card p-6 shadow-[0_24px_60px_-40px_rgb(var(--ink)/0.5)] sm:p-8">
      <Field label="Team or company">
        <input className="field" value={team} maxLength={80} placeholder="For example: Acme Labs" onChange={(e) => setTeam(e.target.value)} />
      </Field>

      <fieldset>
        <legend className="font-display text-lg font-semibold">What goes in the kit</legend>
        <p className="text-sm text-slate">
          The accounts that would lock you out of everything: cloud root, domain registrar, code hosting, the password manager&rsquo;s admin.
          The details are encrypted. The names are printed on the procedure for the whole team, so write a name only, not the login.
        </p>
        <ol className="mt-3 space-y-4">
          {items.map((item, i) => (
            <li key={i} className="rounded-2xl bg-paper p-4">
              <div className="flex items-center gap-2">
                <input
                  className="field py-2 font-semibold"
                  aria-label={`Item ${i + 1}: name`}
                  placeholder={['e.g. AWS root account', 'e.g. Domain registrar', 'e.g. GitHub org owner'][i] ?? 'Name'}
                  value={item.name}
                  maxLength={80}
                  onChange={(e) => setItem(i, { name: e.target.value })}
                />
                {items.length > 1 && (
                  <button
                    type="button"
                    className="h-11 w-11 shrink-0 rounded-full text-slate hover:bg-fog hover:text-ink"
                    aria-label={`Remove item ${i + 1}`}
                    onClick={() => setItems((it) => it.filter((_, j) => j !== i))}
                  >
                    ×
                  </button>
                )}
              </div>
              {looksLikeLogin(item.name) && (
                <p className="mt-1 text-sm text-alert">This name will be printed for everyone. Put the login in the box below instead.</p>
              )}
              <textarea
                className="field mt-2 font-mono text-sm"
                rows={rows(item.details)}
                aria-label={`Item ${i + 1}: login, password, recovery codes`}
                placeholder="Login, password, MFA recovery codes, where the hardware token is…"
                value={item.details}
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                data-gramm="false"
                data-gramm_editor="false"
                data-enable-grammarly="false"
                data-lt-active="false"
                onChange={(e) => setItem(i, { details: e.target.value })}
              />
            </li>
          ))}
        </ol>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button type="button" className="btn-quiet px-4 py-2 text-sm" onClick={() => setItems((it) => [...it, { name: '', details: '' }])}>
            Add an item
          </button>
          <span className={`text-sm ${tooLong ? 'text-alert' : 'text-slate'}`} aria-live="polite">
            {tooLong
              ? `Too long by ${bytes - QR_TEXT_LIMIT} bytes: move some items to a second kit, so every share still fits a QR code.`
              : `${bytes} of ${QR_TEXT_LIMIT} bytes: every share gets a QR code, locked with a key or not`}
          </span>
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-display text-lg font-semibold">Who holds a share</legend>
        <p className="text-sm text-slate">
          Cofounders, a lead engineer, an advisor: people who will not all be on the same plane. A phone or Signal number helps them find each
          other at 3 a.m.; it is printed on every kit.
        </p>
        <div className="mt-3 space-y-4">
          <Stepper label="Holders" value={total} min={MIN_SHARES} max={MAX_SHARES} onChange={setHolderCount} />
          <Stepper label="Needed to open it" value={threshold} min={MIN_SHARES} max={total} onChange={setThreshold} />
          <div className="flex items-center gap-4 rounded-2xl bg-paper px-4 py-3">
            <People total={total} threshold={threshold} />
            <p className="text-sm leading-snug">
              Any {threshold} of {total} open it. No single person can.{' '}
              <span className="text-slate">
                {total - threshold === 0 ? 'Everyone is needed, so one lost share locks the kit.' : `${total - threshold} can be away or lose their share.`}
              </span>
            </p>
          </div>
        </div>
        <ol className="mt-4 space-y-3">
          {holders.map((h, i) => (
            <li key={i} className="grid gap-2 sm:grid-cols-[1.1fr_0.9fr_1.4fr]">
              <input className="field py-2" aria-label={`Holder ${i + 1}: name`} placeholder={`Holder ${i + 1}`} value={h.name} maxLength={60} onChange={(e) => setHolder(i, { name: e.target.value })} />
              <input className="field py-2" aria-label={`Holder ${i + 1}: role`} placeholder="Role" value={h.role} maxLength={40} onChange={(e) => setHolder(i, { role: e.target.value })} />
              <input
                className="field py-2"
                aria-label={`Holder ${i + 1}: phone or Signal (optional)`}
                placeholder="Phone or Signal (optional)"
                value={h.contact}
                maxLength={40}
                onChange={(e) => setHolder(i, { contact: e.target.value })}
              />
            </li>
          ))}
        </ol>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-display text-lg font-semibold">The rules, printed in every kit</legend>
        <Field label="When to break the glass">
          <textarea className="field [field-sizing:content]" rows={rows(when)} value={when} maxLength={500} onChange={(e) => setWhen(e.target.value)} />
        </Field>
        <Field label="Before opening it">
          <textarea className="field [field-sizing:content]" rows={rows(before)} value={before} maxLength={500} onChange={(e) => setBefore(e.target.value)} />
        </Field>
        <Field label="After using it">
          <textarea className="field [field-sizing:content]" rows={rows(after)} value={after} maxLength={500} onChange={(e) => setAfter(e.target.value)} />
        </Field>
        <Field label="When a holder leaves">
          <textarea className="field [field-sizing:content]" rows={rows(leaving)} value={leaving} maxLength={500} onChange={(e) => setLeaving(e.target.value)} />
        </Field>
        <Field label="First practice run" hint="Once a year the holders open the kit together and check every credential still works.">
          <input type="date" className="field max-w-[14rem]" value={drill} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDrill(e.target.value)} />
        </Field>
        <Field label="Replaces an older kit? (optional)" hint="Its set code, printed on the old kits, so holders know which papers to destroy.">
          <input className="field max-w-[14rem] font-mono" value={replaces} maxLength={12} placeholder="e.g. 3FA2-91C0" onChange={(e) => {
              // Any spacing or dash is accepted; the dash goes back after the first four characters.
              const v = e.target.value.toUpperCase().replace(/[\s\-\u2010-\u2015]/g, '');
              setReplaces(v.length > 4 ? `${v.slice(0, 4)}-${v.slice(4)}` : v);
            }}
          />
          {replaces && !SET_CODE.test(replaces) && <p className="mt-1 text-sm text-alert">A set code looks like 3FA2-91C0 (on every share of the old kit). Fix it or leave the box empty to make the kits.</p>}
        </Field>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-xl bg-alert/10 px-4 py-3 text-alert">
          {error}
        </p>
      )}
      {missing && <p className="text-sm text-slate">{missing}</p>}
      <button type="submit" className="btn-primary w-full py-3.5 text-lg" disabled={busy || !!missing || tooLong}>
        {busy ? 'Making and checking the kit…' : `Make ${total} kits`}
      </button>
    </form>
  );
}

function Results({ made, onReset }: { made: Made; onReset: () => void }) {
  const total = made.shares.length;
  const keys = useKeyLock(made.shares, made.qrs, (i) => `Break-glass share ${i + 1} of ${total}, set ${setCode(made.setId)}`);
  const { shares, qrs, keyLocked, markHandedOut } = keys;
  const [names, setNames] = useState(() => made.holders.map((h) => h.name));
  const [error, setError] = useState<string | null>(null);
  const saved = keys.allSaved;
  /** What the roster looked like when each kit was downloaded, to spot kits that are now out of date. */
  const [downloadedAs, setDownloadedAs] = useState<(string | null)[]>(() => made.shares.map(() => null));
  const canLock = securityKeyAvailable();

  useLeaveGuard(!saved);

  const kit = (): KitInfo => ({
    ...made.kit,
    holders: names.map((n, i) => ({ name: clean(n.trim()), role: made.holders[i].role, contact: made.holders[i].contact, key: keyLocked[i] })),
  });
  const roster = JSON.stringify(kit().holders);
  const [procedureAs, setProcedureAs] = useState<string | null>(null);
  const staleKits = downloadedAs.map((r, i) => (r !== null && r !== roster ? `kit ${i + 1}` : '')).filter(Boolean);
  const stale = [...staleKits, ...(procedureAs !== null && procedureAs !== roster ? ['the team procedure'] : [])];

  const sheet = (i: number): ShareSheet => {
    const role = made.holders[i].role;
    const name = clean(names[i].trim());
    return {
      share: shares[i],
      number: i + 1,
      total,
      threshold: made.threshold,
      setId: made.setId,
      hasPassphrase: false,
      holder: name ? `${name}${role ? ` (${role})` : ''}` : role || undefined,
      from: made.kit.team,
      keyLocked: keyLocked[i],
      brand: 'breakglass',
      site: made.kit.site,
    };
  };

  const download = async (i: number) => {
    setError(null);
    try {
      const text = shares[i];
      const { holderKitPdf } = await import('./pdf');
      const pdf = await holderKitPdf(sheet(i), kit(), i);
      const who = names[i].trim().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40);
      saveFile(pdf, `break-glass-${setCode(made.setId)}-kit-${i + 1}-of-${total}${who ? '-' + who.replace(/-+$/, '') : ''}.pdf`, 'application/pdf');
      markHandedOut([i], [text]);
      setDownloadedAs((d) => d.map((x, j) => (j === i ? roster : x)));
    } catch {
      setError('The PDF could not be made. Copy the share code instead; it works just as well.');
    }
  };

  const downloadProcedure = async () => {
    setError(null);
    try {
      const { teamSummaryPdf } = await import('./pdf');
      saveFile(await teamSummaryPdf(kit()), `break-glass-${setCode(made.setId)}-procedure.pdf`, 'application/pdf');
      setProcedureAs(roster);
    } catch {
      setError('The procedure could not be made.');
    }
  };

  const downloadDrill = () => {
    const ics = reminderIcs({
      title: `Break-glass practice run: ${made.kit.team} (set ${setCode(made.setId)})`,
      description: `${made.kit.drill} Open it at ${made.kit.site}/restore. The full procedure is on the team's procedure page.`,
      start: new Date(`${made.kit.drillDate}T00:00:00Z`),
      rule: 'FREQ=YEARLY',
      alarm: '-P14D',
    });
    saveFile(ics, `break-glass-practice-${setCode(made.setId)}.ics`, 'text/calendar');
  };

  const lock = async (i: number) => {
    setError(null);
    await keys.lock(i);
  };

  const reset = () => {
    if (!saved && !window.confirm('Not every kit has been saved yet. Start over and lose these shares?')) return;
    onReset();
  };

  return (
    <section aria-labelledby="ready" className="mx-auto max-w-6xl px-5 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="ready" className="text-4xl font-extrabold sm:text-5xl">
            {made.kit.team}: {total} kits ready
          </h1>
          <p className="mt-3 max-w-prose text-lg text-slate">
            Any {made.threshold} holders together open the kit. Every kit carries the pattern <SetPattern setId={made.setId} />.
          </p>
          <p className="mt-3 text-sea" role="status">
            Checked: every share was read back, and {made.checked === 1 ? 'a group' : `${made.checked} groups`} of {made.threshold} opened the kit.
          </p>
        </div>
        <button type="button" className="btn-quiet" onClick={reset}>
          Start over
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-alert/10 px-4 py-3 text-alert">
          {error}
        </p>
      )}
      {stale.length > 0 && (
        <p role="status" className="mt-4 rounded-xl bg-lamp/20 px-4 py-3">
          The list of holders changed after {stale.join(', ')} {stale.length > 1 ? 'were' : 'was'} downloaded. Download{' '}
          {stale.length > 1 ? 'them' : 'it'} again so every paper shows the same list, and delete the old file{stale.length > 1 ? 's' : ''}.
        </p>
      )}
      {canLock && (
        <p className="mt-6 max-w-prose text-slate">
          <strong className="text-ink">A security key can hold a share,</strong> for example one kept in the office safe. That share then opens only
          with the key, its paper and the key&rsquo;s PIN. Use a different key for each share you lock. Lock before downloading the kits.
        </p>
      )}
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shares.map((share, i) => (
          <ShareTicket
            key={i}
            setId={made.setId}
            total={total}
            index={i}
            share={share}
            qr={qrs[i]}
            keyLocked={keyLocked[i]}
            delay={i * 70}
            holder={names[i]}
            holderPlaceholder={made.holders[i].role ? `Name (${made.holders[i].role})` : 'Name'}
            onHolder={(v) => setNames((n) => n.map((x, j) => (j === i ? v : x)))}
            onCopied={() => {
                      markHandedOut([i]);
            }}
            onDownload={() => void download(i)}
            onLock={canLock && !keyLocked[i] && keys.locking === null ? () => void lock(i) : null}
            busy={keys.locking === i}
            status={
              <KeyLockStatus
                waiting={keys.locking === i}
                note={keys.notes[i]}
                error={keys.error?.at === i ? keys.error.text : null}
                onStop={keys.stop} kit
              />
            }
          />
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-start gap-x-8 gap-y-4 rounded-3xl border border-fog bg-card p-6">
        <div className="min-w-[14rem] flex-1">
          <button type="button" className="btn-quiet" onClick={() => void downloadProcedure()}>
            Download the procedure for the team
          </button>
          <p className="mt-2 text-sm text-slate">The rules, the holders, what the kit opens and a use log. No share, nothing secret: share it with the team.</p>
        </div>
        <div className="min-w-[14rem] flex-1">
          <button type="button" className="btn-quiet" onClick={downloadDrill}>
            Add the yearly practice run to a calendar
          </button>
          <p className="mt-2 text-sm text-slate">A calendar file to send to the holders, with a reminder two weeks before. It contains no share.</p>
        </div>
      </div>
      <div className="night mt-10 rounded-3xl px-6 py-7 sm:px-8">
        <h2 className="text-2xl font-extrabold">Before you close this tab</h2>
        <ul className="mt-4 grid gap-3 text-[1.02rem] sm:grid-cols-2">
          <li>Give each holder their own kit, in person or on paper. Never send all of them through the same channel.</li>
          <li>Delete the downloaded PDFs once printed or handed over, and clear copied codes from your clipboard history.</li>
          <li>When a credential in the kit changes, or a holder leaves, the kit is out of date: make a new one.</li>
          {keyLocked.some(Boolean) && <li>A key-locked share needs its key, its paper and the key&rsquo;s PIN. Keep all three where they will be found.</li>}
          <li>
            Try it now: <Link to="/restore" target="_blank" className="text-[#F4B942]">open the kit</Link> with {made.threshold} of the shares.
          </li>
          <li>Closing this tab erases everything here. Nothing was sent anywhere, so nothing can be recovered.</li>
        </ul>
      </div>
    </section>
  );
}

function Honest() {
  return (
    <section aria-labelledby="limits" className="mx-auto mt-20 max-w-6xl px-5">
      <h2 id="limits" className="text-3xl font-extrabold">What it is, and what it is not</h2>
      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <ul className="space-y-4">
          <li>
            <strong>No single person can open it.</strong> <span className="text-slate">Not a founder who leaves, not a stolen laptop.</span>
          </li>
          <li>
            <strong>Nothing to run or pay for.</strong> <span className="text-slate">No server, no account, no vendor. Paper, people and an open-source page.</span>
          </li>
          <li>
            <strong>Works when everything else is down.</strong>{' '}
            <span className="text-slate">
              Once loaded, opening works offline. The shares also open on lightkpr.com and in its downloaded copy, except shares locked with a security
              key, which need the website.
            </span>
          </li>
        </ul>
        <ul className="space-y-4">
          <li>
            <strong>No audit log.</strong>{' '}
            <span className="text-slate">Enough holders can open it without telling anyone. The procedure asks them to; nothing enforces it.</span>
          </li>
          <li>
            <strong>It goes stale.</strong> <span className="text-slate">A changed password makes the kit wrong. The yearly practice run is how you find out.</span>
          </li>
          <li>
            <strong>Not a compliance product.</strong>{' '}
            <span className="text-slate">It is a free tool with no warranty; check it against your own security policy.</span>
          </li>
        </ul>
      </div>
    </section>
  );
}

export function Kit() {
  useTitle('');
  const [made, setMade] = useState<Made | null>(null);
  useEffect(() => {
    if (made) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [made]);
  if (made) return <Results key={made.setId} made={made} onReset={() => setMade(null)} />;
  return (
    <div>
      <section className="mx-auto grid max-w-6xl items-start gap-10 px-5 pt-6 lg:grid-cols-[1fr_1.2fr] lg:gap-16 lg:pt-14">
        <div className="lg:sticky lg:top-10">
          <h1 className="text-[2.6rem] font-extrabold leading-[1.02] sm:text-6xl">The emergency access to your company, split between people.</h1>
          <p className="mt-6 max-w-prose text-xl leading-relaxed text-slate">
            Root logins and recovery codes usually live in one founder&rsquo;s head or one shared vault. Break Glass turns them into printed kits for
            a few trusted people: any two of three, say, can open them together; nobody can alone.
          </p>
          <ol className="mt-6 max-w-prose list-decimal space-y-1.5 pl-5 text-slate marker:font-semibold marker:text-ink">
            <li>List the accounts and their credentials.</li>
            <li>Choose the holders and how many are needed.</li>
            <li>Print a kit for each: their share, and the procedure for when and how to open it.</li>
            <li>Practise once a year.</li>
          </ol>
          <p className="mt-6 max-w-prose text-sm text-slate">
            Everything happens in this browser tab and nothing is sent anywhere. Once the page has loaded you can disconnect from the internet before
            typing credentials; making and printing the kits still works.
          </p>
        </div>
        <Maker onMade={setMade} />
      </section>
      <Honest />
    </div>
  );
}
