import { Link } from 'react-router-dom';
import { useTitle } from '../lib/useTitle';
import { COMMIT, KOFI, OFFLINE_BYTES, OFFLINE_SHA256, OFFLINE_URL, REPO, STANDALONE, siteUrl } from '../lib/env';

function Point({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li>
      <h4 className="font-sans text-[1.05rem] font-semibold">{title}</h4>
      <p className="mt-1 leading-relaxed text-slate">{children}</p>
    </li>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-16">
      <h2 id={id} className="border-t border-fog pt-6 text-[2rem] font-light">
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
      <h1 className="text-[2.5rem] font-light sm:text-[3.4rem]">How it works</h1>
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
              <span className="pt-px font-display text-[1.6rem] font-light leading-none text-lamp">{i + 1}</span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="mt-0.5 leading-relaxed text-slate">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 leading-relaxed">
          Before the shares are shown, the page reads each one back and opens the secret with it, so a share that would not work is never handed
          out.
        </p>
        <p className="mt-4 leading-relaxed">
          Opening reverses it: the shares rebuild the key, the key unlocks the message, and the lock checks that nothing was changed. A typo, a damaged
          share, a share from a different secret or a deliberately altered one is caught and named, instead of giving you a wrong message.
        </p>
      </Section>

      <Section id="files" title="Splitting a file">
        <p className="leading-relaxed">
          A file is too big to put on paper, so it is handled differently. The file is encrypted (with a key made from the same random key) into
          a separate <span className="font-mono">.lkpr</span> file, and the shares only hold that key and a fingerprint of the locked file. The
          shares stay short, and the locked file can be kept anywhere: cloud storage, a USB stick, a copy with each share holder. On its own it
          is unreadable.
        </p>
        <p className="mt-4 leading-relaxed">
          The catch: to open it, people need enough shares <em>and</em> one copy of the locked file. If every copy of the file is lost, the
          secret is lost. Its size is not hidden, and its name is kept inside the encryption. Files up to 50 MB; on phones, large files may be
          too much for the browser.
        </p>
      </Section>

      <Section id="offline" title="Using it offline">
        <p className="leading-relaxed">
          Once the page has loaded, everything it needs is in memory: it keeps working with the network turned off. Disconnecting before you type
          the secret is the most careful way to use it, because then nothing can be sent, not even by mistake. It does not protect against
          malware already on the device.
        </p>
        {!STANDALONE ? (
          <>
            <p className="mt-4 leading-relaxed">
              You can also keep LightKPR as a single file and open it in a browser on any computer, even one that never goes online. It is the
              same code as this site, built from version <span className="font-mono">{COMMIT}</span>, and its own security rules forbid it from
              contacting any server. QR codes it makes still point to lightkpr.com; pasting the share code works everywhere. Camera scanning
              may not work when it is opened from a file.
            </p>
            <p className="mt-4">
              <a href={OFFLINE_URL} download="lightkpr-offline.html" className="btn-primary">
                Download LightKPR for offline use (one HTML file{OFFLINE_BYTES ? `, ${(OFFLINE_BYTES / 1024 / 1024).toFixed(1)} MB` : ''})
              </a>
            </p>
            {OFFLINE_SHA256 && (
              <p className="mt-3 break-all text-sm text-slate">
                SHA-256: <span className="font-mono">{OFFLINE_SHA256}</span>. This lets you check that a copy you got from someone else is the
                same as this one. It does not prove the code is good; the code itself is <a href={REPO}>public</a> for that.
              </p>
            )}
          </>
        ) : (
          <p className="mt-4 leading-relaxed">
            This is the downloaded copy, version <span className="font-mono">{COMMIT}</span>. The latest version is at{' '}
            <a href={siteUrl('/')}>lightkpr.com</a>.
          </p>
        )}
      </Section>

      <Section id="security-keys" title="A security key as a holder">
        <p className="leading-relaxed">
          After making shares, you can lock any of them with a security key, such as a YubiKey. That share then opens only with that key, its paper
          and the key&rsquo;s PIN. So the key counts as one of the holders: with &ldquo;any 2 of Mum, Alex and my YubiKey&rdquo;, whoever has the
          key and its PIN can open the secret with either of them, and Mum and Alex can open it together. Nobody can with the key alone.
        </p>
        <p className="mt-4 leading-relaxed">
          How: the key computes a value from a secret that never leaves it (the WebAuthn PRF extension, known on the key as hmac-secret), and that
          value encrypts the share. The locked share is kept on paper or as a code like any other, and only the one key it was locked with can open
          it. Each locked share needs its own key: while the shares are on screen, LightKPR refuses to lock two of them with the same key. Put a label on each key saying which share it opens.
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed marker:text-slate">
          <li>
            Whoever opens it needs the key, its paper and the PIN. If the key has no PIN yet, the browser asks you to choose one: make sure someone
            will know it. Too many wrong PINs reset the key, and a lost, broken or reset key is a lost share. Count it like a person who might lose
            their paper.
          </li>
          <li>
            It works on lightkpr.com in a recent Chrome or Edge on a computer (other browsers may work too), not in the downloaded copy, because
            browsers do not allow security keys in a file. If lightkpr.com disappears, the share can still be opened with the key, but only by
            someone comfortable with computers writing a short program from the method in the <a href={`${REPO}/blob/master/docs/FORMAT.md#key-shares`}>format description</a>.
          </li>
          <li>The key must support the PRF extension: most YubiKey 5 keys and other FIDO2 keys with hmac-secret do.</li>
          <li>
            LightKPR asks for a separate security key, and refuses passkeys on a phone, computer or password manager when the browser reports them as
            such: those can be synced to an online account. It cannot prove what kind of key was used.
          </li>
        </ul>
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
            The code is open source, the share format is documented, and you can download the whole tool as one file. Shares can be opened even if
            lightkpr.com disappears.
          </Point>
          <Point title="Works offline">Once loaded it needs no network, so you can disconnect before typing anything.</Point>
          <Point title="Safe against quantum computers">
            Quantum computers threaten public-key cryptography (RSA, elliptic curves), and LightKPR uses none. Shamir’s method cannot be broken by
            any amount of computing, quantum or not. The best known quantum attack on AES-256 and SHA-256 leaves them about as strong as 128-bit
            keys are today, far beyond reach. So shares made today stay safe even if large quantum computers arrive. One caveat lies outside the
            shares: the web’s HTTPS certificates still rely on signatures a quantum computer could forge, which would let an attacker serve a
            fake page. A downloaded copy checked against its hash avoids that.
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
            contact any other server (its security policy forbids it, and your browser enforces that), the code is public, and you can keep your
            own copy. Still, use a device you trust, ideally offline.
          </Point>
          <Point title="Whoever opens it sees it">
            The person who combines the shares sees the secret on their screen, and so does anything watching their device.
          </Point>
          <Point title="Size limits">
            Text up to about 4,000 characters, and about 1,000 if you want QR codes. Files up to 50 MB, and those need the locked file kept safe as
            well as the shares.
          </Point>
          <Point title="Downloads and clipboards remember">
            Downloaded PDFs stay in your downloads folder and copied codes can stay in clipboard history. Delete them once the shares are handed
            out, or several shares end up together on one device.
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
          No cookies, no analytics, no accounts, and nothing stored on your device. The page makes no requests to other servers: fonts and the QR
          reader are served from here. What you type, the files you choose and the shares never leave your browser. The QR codes hold a link
          with the share after a <code className="font-mono">#</code>, the part of an address browsers never send to a server. The site is
          delivered through Cloudflare, which sees your IP address like any network carrying web traffic; our server keeps no visit logs. The
          details are in <Link to="/terms#privacy">terms and privacy</Link>.
        </p>
      </Section>

      <Section id="details" title="Details for the technically curious">
        <ul className="list-disc space-y-2 pl-5 leading-relaxed marker:text-slate">
          <li>Encryption: AES-256-GCM through the browser’s Web Crypto API, with the share header as authenticated data.</li>
          <li>
            Key derivation: HKDF-SHA256 from the split key. With a passphrase, also Argon2id (64 MiB of memory, 3 passes, random salt), which
            makes each guess cost memory as well as time; passphrase shares made up to 4 December 2026 used PBKDF2-SHA256 with 600,000 rounds
            and still open.
          </li>
          <li>
            Key shares: the share&rsquo;s bytes under AES-256-GCM, with a key from HKDF-SHA256 over the security key&rsquo;s PRF output (32 random
            bytes of salt, user verification always required).
          </li>
          <li>No public-key cryptography anywhere, so there is nothing for a quantum computer’s known attacks (Shor’s algorithm) to break.</li>
          <li>
            Splitting: <a href="https://github.com/privy-io/shamir-secret-sharing">shamir-secret-sharing</a> over GF(256), splitting only the 32-byte
            key, so shares stay small and longer messages still fit in a QR code.
          </li>
          <li>Padding to 64, 128, 256 … 4096 bytes. Each share carries a set id, its number, the threshold and a SHA-256 checksum.</li>
          <li>
            Files: AES-256-GCM under a second HKDF key (info “lightkpr v3 file key”); the shares carry the SHA-256 of the locked file, so the wrong
            file is refused before decrypting.
          </li>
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
          <a href={`${REPO}/tree/product-v1`}>product-v1</a> tag, with its <a href={siteUrl('/security-audit-2026-09.pdf')}>2026-09 security review</a> (PDF), which covers that earlier
          version, not this one.
          That version offered a “quantum-resistant” ML-KEM option; it added nothing to this design, so new shares do not use it.
        </p>
      </Section>

      <p className="mt-16 border-t border-fog pt-6 leading-relaxed text-slate">
        LightKPR is free and stays free. If it helped you, you can <a href={KOFI}>keep the light on</a> with a tip on Ko-fi.
      </p>
    </article>
  );
}
