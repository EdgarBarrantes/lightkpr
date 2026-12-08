import { Link } from 'react-router-dom';
import { REPO } from '../lib/env';
import { useTitle } from '../lib/useTitle';

const UPDATED = '2026-12-08';

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-12">
      <h2 id={id} className="border-t border-fog pt-6 text-[1.7rem] font-light">
        {title}
      </h2>
      <div className="mt-3 space-y-3 leading-relaxed">{children}</div>
    </section>
  );
}

export function Terms() {
  useTitle('Terms and privacy');
  return (
    <article className="mx-auto max-w-3xl px-5 pt-6 lg:pt-14">
      <h1 className="text-[2.5rem] font-light sm:text-[3.4rem]">Terms and privacy</h1>
      <p className="mt-4 text-slate">Last changed {UPDATED}. Written to be read, in plain language.</p>

      <Block id="what" title="What LightKPR is">
        <p>
          LightKPR is free, open-source software, run as a personal project by Edgar Barrantes. It is a tool that runs in your browser, not a
          service: there is no account, nothing is stored for you, and nobody can recover a secret for you. The same terms cover Break Glass, at breakglass.lightkpr.com, which is the same code with a page for teams. The code is
          published under the{' '}
          <a href={`${REPO}/blob/master/LICENSE`}>MIT licence</a>.
        </p>
      </Block>

      <Block id="terms" title="Terms of use">
        <ul className="list-disc space-y-2 pl-5 marker:text-slate">
          <li>
            <strong>No warranty.</strong> LightKPR is provided as it is, without any warranty or guarantee that it fits your purpose, is free of
            errors, or will stay available. It has not been independently audited.
          </li>
          <li>
            <strong>You keep the pieces.</strong> Whether a secret can be opened later depends only on the shares, the locked file and the
            passphrase you chose. If too many are lost, the secret is lost, and no one can get it back.
          </li>
          <li>
            <strong>Not advice.</strong> LightKPR is not legal, financial or estate-planning advice, and shares are not a will. If what you split
            matters for an inheritance, ask a professional how to make it count.
          </li>
          <li>
            <strong>Use it lawfully.</strong> You are responsible for what you encrypt and share, for having the right to share it, and for
            following the laws where you live, including any rules about encryption.
          </li>
          <li>
            <strong>Liability.</strong> As far as the law allows, LightKPR and its author are not liable for any loss or damage arising from its
            use, including the loss of a secret or of data. Nothing here limits liability that the law does not allow to be limited.
          </li>
          <li>
            <strong>Changes.</strong> The site may change or go offline. Shares made with it can still be opened with the open-source code; the
            format is documented in the repository.
          </li>
        </ul>
      </Block>

      <Block id="privacy" title="Privacy">
        <p>
          <strong>What you type, the files you choose and the shares never leave your browser.</strong> The page has no server to send them to,
          and its security policy, enforced by your browser, forbids it from contacting any other server. There are no cookies, no analytics, no
          trackers, and nothing is stored on your device by this site.
        </p>
        <p>
          <strong>Delivering the page.</strong> lightkpr.com is served through Cloudflare, which protects and delivers the site. Like any network
          that carries web traffic, Cloudflare processes technical data such as your IP address and browser details to do that, under its own{' '}
          <a href="https://www.cloudflare.com/privacypolicy/">privacy policy</a>. The server behind it, rented from Contabo, does not keep logs of
          visits to lightkpr.com. Links in QR codes carry the share after a <code className="font-mono">#</code>, a part of the address that
          browsers never send to any server.
        </p>
        <p>
          <strong>Tips.</strong> The &ldquo;Keep the light on&rdquo; link goes to Edgar&rsquo;s page on Ko-fi, a separate site with its own{' '}
          <a href="https://more.ko-fi.com/privacy">privacy policy</a>. Nothing from Ko-fi loads on this site, and this site tells Ko-fi nothing.
        </p>
        <p>
          <strong>Email.</strong> If you write to an @lightkpr.com address, the message is forwarded to Edgar&rsquo;s personal mailbox and used only
          to reply to you. It is not shared with anyone else.
        </p>
        <p>
          <strong>Who is responsible, and your rights.</strong> Edgar Barrantes is responsible for this site. Write to{' '}
          <a href="mailto:privacy@lightkpr.com">privacy@lightkpr.com</a> with any question or request. Where data protection law such as the
          GDPR applies, you can ask what data is held about you, have it corrected or deleted, and complain to a data protection authority. As
          the site keeps nothing about visitors, there is normally nothing to hand over. The legal basis for delivering the site securely is a
          legitimate interest in running a working, protected website.
        </p>
      </Block>

      <Block id="security" title="Reporting a problem">
        <p>
          If you find a security problem, write to <a href="mailto:security@lightkpr.com">security@lightkpr.com</a> or open an issue on{' '}
          <a href={REPO}>GitHub</a> (for anything sensitive, email first). The whole design is described in{' '}
          <Link to="/how-it-works">How it works</Link>.
        </p>
      </Block>
    </article>
  );
}
