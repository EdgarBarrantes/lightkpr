# LightKPR

A dead man's switch for sensitive information. A user encrypts a "beacon" in the browser,
splits it into shares with Shamir's Secret Sharing, hands the shares to trusted people, and
checks in on a schedule. If the check-ins stop, the shares LightKPR holds are emailed to the
designated contacts after a grace period. Anyone holding enough shares can restore the beacon
on the public restore page without an account.

## How it works

1. **Encrypt in the browser.** The beacon text (plus a key for any attached files) is
   encrypted with AES-256-GCM using the Web Crypto API. Optionally a hybrid ML-KEM
   (FIPS 203) + AES scheme can be selected.
2. **Split.** The ciphertext and the key are each split into `n` shares of which `t` are
   needed (`shamir-secret-sharing`). Every share carries the metadata needed to restore
   without the server (algorithm, ML-KEM ciphertext).
3. **Distribute.** Shares are downloaded as PDFs/QR codes. The owner may also assign shares
   to contacts; those shares are stored by LightKPR and emailed to the contact. By default
   LightKPR refuses to hold `t` or more shares of a beacon, so it can never reconstruct
   it; the owner can explicitly opt in to full server custody.
4. **Check in.** The owner checks in every `check_in_interval` days. Missing a check-in
   triggers warnings to the owner and contacts; when the grace period ends the stored
   shares are released. The owner can also trigger an emergency release manually.
5. **Restore.** Contacts combine shares on `/restore`. Attached files are downloaded from
   the storage backend and decrypted locally with the file key found inside the beacon.

The server stores only: beacon metadata (description, share counts, schedule), a SHA-256
digest of the beacon key, the shares the owner chose to assign, and encrypted file blobs.

## Stack

- React 18 + TypeScript + Vite, Tailwind CSS
- Supabase: Postgres (RLS), Auth (with native TOTP MFA), Storage, Edge Functions
- Vercel: static hosting plus serverless functions in `api/` (file uploads, PayPal verification)
- Storage backends: Supabase Storage, Cloudflare R2, Arweave, or user supplied links
- Payments: PayPal (server-verified) and Stripe (webhook-activated)
- Email: Resend through the `send-email` / `process-notifications` edge functions

## Development

```bash
pnpm install
cp .env.example .env      # fill in VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
pnpm dev
```

Checks run in CI and should pass locally before pushing:

```bash
pnpm typecheck            # app, vite config and api/ functions
pnpm lint
pnpm vitest run
pnpm build
bash scripts/validate-migrations.sh   # needs a local PostgreSQL 16 (PGHOST/PGPORT/PGUSER)
```

`scripts/validate-migrations.sh` applies `supabase.sql` and every file in
`supabase/migrations/` to a fresh database with a stub `auth` schema, re-applies the
hardening migration to prove it is idempotent, and runs behavioural assertions
(`scripts/sql/assertions.sql`) covering authorization, the custody cap, the grace period
flow and the MFA policy.

## Deployment

**Now (since 2026-12-04):** lightkpr.com runs on poseidon (see the olympus repo) as a static
nginx image, built without Supabase settings, so it runs in its free mode: `/light` and
`/restore` work in the browser, and accounts show a "not open yet" notice (`accountsOpen` in
`src/config/supabase.ts`). Deploy a commit with `scripts/deploy.sh` (`Dockerfile`,
`deploy/nginx.conf`, `deploy/compose.yml`). The `api/` functions are not served there.

**With accounts (Vercel + Supabase):** See [docs/PRODUCTION_CHECKLIST.md](docs/PRODUCTION_CHECKLIST.md) for the ordered list of
environment variables, Supabase settings (cron jobs, storage CORS, MFA), Stripe/PayPal
webhooks and post-deploy verification. Historical planning documents from earlier
iterations are kept in `docs/archive/` for reference only; they no longer describe the
current code.

## Security

An independent-style security review of this codebase, including the issues found and
how they were remediated, is published at `/security` on the site and as a PDF in
`public/security-audit-2026-09.pdf`. Report vulnerabilities to security@lightkpr.com.

## License

MIT
