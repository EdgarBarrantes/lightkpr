import { Link } from 'react-router-dom';
import { useTitle } from '../lib/useTitle';

const REPO = 'https://github.com/EdgarBarrantes/lightkpr';

function Point({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li>
      <h4 className="font-sans text-[1.05rem] font-bold">{title}</h4>
      <p className="mt-1 leading-relaxed text-slate">{children}</p>
    </li>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-16">
      <h2 id={id} className="text-3xl font-extrabold">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function About() {
  useTitle('How it works');
  return (
    <article className="mx-auto max-w-3xl px-5 pt-6 lg:pt-14">
      <h1 className="text-[2.4rem] font-extrabold leading-[1.05] sm:text-5xl">How it works</h1>
      <p className="mt-5 max-w-prose text-xl leading-relaxed text-slate">
        LightKPR locks your secret and spreads the key among several people, so that no one of them can open it, but enough of them together can.
      </p>

      <Section id="making" title="When you make shares">
        <ol className="space-y-5">
          {[
            ['Your browser makes a random key.', 'A 256-bit key, from the browser’s own secure random generator.'],
            [
              'It locks your message with that key.',
              'AES-256-GCM, the standard encryption used by banks and messaging apps. The message is padded first, so the shares do not reveal its exact length.',
            ],
            [
              'It splits the key into shares.',
              'With Shamir’s Secret Sharing: a mathematical method where fewer than the needed number of shares give no information at all about the key, however much computing power someone has.',
            ],
            [
              'Each share gets a piece of the key and a copy of the locked message.',
              'So any group of the needed size has everything required, and nothing else. Then the page forgets the key and your message.',
            ],
          ].map(([title, text], i) => (
            <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lamp font-display text-lg font-extrabold text-[#14233A]">{i + 1}</span>
              <div>
                <p className="font-bold">{title}</p>
                <p className="mt-0.5 leading-relaxed text-slate">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 leading-relaxed">
          Opening reverses it: the shares rebuild the key, the key unlocks the message, and the lock checks that nothing was changed. A typo, a damaged
          share, a share from a different secret or a deliberately altered one is caught and named, instead of giving you a wrong message.
        </p>
      </Section>

      <Section id="good" title="What it is good at">
        <ul className="space-y-5">
          <Point title="Nothing to trust but paper and people">
            No account, no server holding your data, no company that has to still exist when the shares are needed. The shares are the whole system.
          </Point>
          <Point title="One share reveals nothing">
            A share that is lost, stolen or found in a drawer is harmless as long as fewer than the needed number end up together.
          </Point>
          <Point title="Some shares can be lost">
            With 2 needed out of 3, any one can be lost or destroyed and the secret still opens. You choose the margin.
          </Point>
          <Point title="Mistakes and tampering are caught">
            Every share has a checksum, and the lock itself detects any change. Extra shares are used to route around a bad one.
          </Point>
          <Point title="It does not depend on this website">
            The code is open source and the share format is documented, so the shares can be opened with a copy of the code even if lightkpr.com
            disappears.
          </Point>
          <Point title="Ready for quantum computers">
            Shamir’s method cannot be broken by any amount of computing, and AES-256 keeps a large safety margin against known quantum attacks.
          </Point>
        </ul>
      </Section>

      <Section id="short" title="Where it falls short">
        <ul className="space-y-5">
          <Point title="Nothing happens on its own">
            There is no timer, no check-in and no automatic release. Your people have to know the shares exist, and decide together when to open
            them.
          </Point>
          <Point title="Enough people can open it without you">
            Any group holding the needed number of shares can read the secret whenever they like, without asking you. Pick people who do not all
            know each other, or add a passphrase so the shares alone are not enough. A forgotten passphrase loses the secret for good, though.
          </Point>
          <Point title="Lose too many shares and it is gone">
            If fewer than the needed number survive, nobody can recover the secret: not you, not LightKPR. There is no reset.
          </Point>
          <Point title="You trust this page and your device while you use it">
            Malware, a rogue browser extension or a tampered copy of this page could see the secret as you type it. This page is not allowed to
            contact any other server (its security policy forbids it, and your browser enforces that), the code is public, and you can run your own
            copy. Still, use a device you trust.
          </Point>
          <Point title="Whoever opens it sees it">
            The person who combines the shares sees the secret on their screen, and so does anything watching their device.
          </Point>
          <Point title="Text only, and not too long">
            Up to about 4,000 characters, and about 1,000 if you want QR codes. For files, encrypt the file and split its password here.
          </Point>
          <Point title="People and paper are fragile">
            Shares get thrown away, forgotten or misunderstood. Tell each person what they hold, and keep the paper somewhere dry and safe.
          </Point>
          <Point title="Not independently audited">
            The Shamir library it uses has been audited by Cure53 and Zellic, and the encryption is the browser’s own. The code around them has not
            had an outside audit.
          </Point>
        </ul>
      </Section>

      <Section id="privacy" title="Privacy">
        <p className="leading-relaxed">
          No cookies, no analytics, no accounts. The page makes no requests to other servers: fonts and the QR reader are served from here. What you
          type and the shares it makes never leave your browser. The QR codes hold a link with the share after a <code className="font-mono">#</code>,
          the part of an address browsers never send to a server. The server that delivers the page sees ordinary visit logs (address and page),
          like any website, and nothing else.
        </p>
      </Section>

      <Section id="details" title="Details for the technically curious">
        <ul className="list-disc space-y-2 pl-5 leading-relaxed marker:text-slate">
          <li>Encryption: AES-256-GCM through the browser’s Web Crypto API, with the share header as authenticated data.</li>
          <li>Key derivation: HKDF-SHA256 from the split key; with a passphrase, also PBKDF2-SHA256 with 600,000 rounds and a random salt.</li>
          <li>
            Splitting: <a href="https://github.com/privy-io/shamir-secret-sharing">shamir-secret-sharing</a> over GF(256), splitting only the 32-byte
            key, so shares stay small and longer messages still fit in a QR code.
          </li>
          <li>Padding to 64, 128, 256 … 4096 bytes. Each share carries a set id, its number, the threshold and a SHA-256 checksum.</li>
          <li>
            Share format: <a href={`${REPO}/blob/master/docs/FORMAT.md`}>docs/FORMAT.md</a>. Code: <a href={REPO}>github.com/EdgarBarrantes/lightkpr</a>.
          </li>
        </ul>
      </Section>

      <Section id="history" title="Older shares and the earlier version">
        <p className="leading-relaxed">
          LightKPR started as a dead man’s switch service with accounts, check-ins and automatic release. That service never launched; this free
          tool is what remains of it. Shares made with the earlier version (they begin with <code className="font-mono">{'{"secretShare"'}</code>)
          still open on the <Link to="/restore">Open</Link> page. Its code is kept under the{' '}
          <a href={`${REPO}/tree/product-v1`}>product-v1</a> tag, with its <a href="/security-audit-2026-09.pdf">2026-09 security review</a> (PDF).
          That version offered a “quantum-resistant” ML-KEM option; it added nothing to this design, so new shares do not use it.
        </p>
      </Section>
    </article>
  );
}
