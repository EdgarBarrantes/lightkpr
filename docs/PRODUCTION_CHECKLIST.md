# Production checklist

Ordered steps to take LightKPR from this repository to a running production deployment.
Everything here is required unless marked optional.

## 1. Supabase project

1. Create the project and note the URL, anon key and service-role key.
2. **Schema.** Run `supabase.sql`, then every file in `supabase/migrations/` in numeric
   order (001 -> 014). Migration 014 is idempotent and safe to re-run. If the project was
   already running the old schema, 014 converts `check_in_interval` to days and hashes the
   keys that were stored in `verification_hash`.
3. **Auth.**
   - Enable email confirmations and set the site URL / redirect URLs (`/auth/confirm`,
     `/account/security`).
   - Enable **MFA (TOTP)** under Authentication -> Multi-factor. The app enrolls factors
     through the Supabase MFA API and Postgres policies require AAL2 for enrolled users.
   - Optional: configure Google / Apple / Azure / GitHub OAuth providers for `SocialLogin`.
4. **Storage.** Migration 014 creates the private `lightkpr-files` bucket and its
   per-user object policies. Set the bucket's allowed CORS origin to the site URL.
5. **Cron.** Enable the `pg_cron` extension *before* running migration 014 (or re-run it
   after). It schedules:
   - `lightkpr-check-in-reminders` (hourly): `check_secrets_needing_reminders()`
   - `lightkpr-missed-check-ins` (every 15 min): `check_missed_check_ins_and_alert()`
   These queue rows in `notifications`. Delivery is done by the edge functions below.
6. **Edge functions.** Deploy `send-email`, `process-notifications`, `stripe-webhook`,
   `create-payment-intent`, `create-subscription`, `cancel-subscription`,
   `create-portal-session`:
   ```bash
   supabase secrets set RESEND_API_KEY=... EMAIL_FROM="LightKPR <noreply@lightkpr.com>" \
     STRIPE_SECRET_KEY=... STRIPE_WEBHOOK_SECRET=... STRIPE_UNLIMITED_PRICE_ID=price_... \
     SITE_URL=https://lightkpr.com
   supabase functions deploy send-email process-notifications stripe-webhook \
     create-payment-intent create-subscription cancel-subscription create-portal-session
   ```
   Deploy `stripe-webhook` and `process-notifications` with `--no-verify-jwt`
   (Stripe signs its requests; the scheduler below calls the function with the service key).
   Schedule `process-notifications` every 5 minutes with pg_cron + pg_net, or an external
   scheduler, sending `Authorization: Bearer <service role key>`.
7. **First admin.** `INSERT INTO admin_users (user_id, role) SELECT id, 'super_admin' FROM auth.users WHERE email = '<you>';`
8. **Site URL for emails.** `ALTER DATABASE postgres SET app.settings.site_url = 'https://lightkpr.com';`

## 2. Vercel project

Environment variables (Project Settings -> Environment Variables):

| Variable | Scope | Notes |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | all | public |
| `VITE_SITE_URL`, `SITE_URL` | all | canonical origin; `SITE_URL` is the CORS allow-list for `/api/*` |
| `VITE_PAYPAL_CLIENT_ID` | all | public |
| `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENVIRONMENT=live` | server | order verification |
| `VITE_STRIPE_PUBLISHABLE_KEY` | all | optional, enables card payments |
| `SUPABASE_SERVICE_ROLE_KEY` | server | never `VITE_` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | server | optional, enables Cloudflare R2 |
| `ARWEAVE_WALLET_KEY` (and optional `ARWEAVE_WALLET_KEY_TESTING`, `ARWEAVE_ENVIRONMENT`) | server | optional, enables Arweave |

Notes:
- `vercel.json` sends HSTS, `X-Frame-Options`, `X-Content-Type-Options`, Referrer and
  Permissions policies, and a **report-only** Content-Security-Policy. After verifying the
  PayPal and Stripe checkouts in production, rename the header to
  `Content-Security-Policy` to enforce it.
- Serverless request bodies are limited to ~4.5 MB. Arweave uploads go through
  `/api/upload-to-arweave` and are capped at 3 MB; R2 and Supabase uploads go directly from
  the browser with presigned URLs and are not affected.
- The R2 bucket needs a CORS rule allowing `PUT` from the site origin.

## 3. Payments

- **PayPal:** the browser captures the order, then `/api/paypal-capture` fetches the order
  from PayPal, checks status/amount/currency and writes the subscription with the service
  role. Users cannot grant themselves a plan (RLS forbids client writes to `subscriptions`).
- **Stripe:** point the webhook at the `stripe-webhook` edge function with events
  `payment_intent.succeeded`, `payment_intent.payment_failed`,
  `customer.subscription.created|updated|deleted`. The webhook activates plans.
- Prices are defined in `src/config/plans.ts` (display), `api/paypal-capture.ts` (PayPal
  verification) and `supabase/functions/_shared/plans.ts` (Stripe). The browser never
  sends an amount or price id; the webhook refuses payments below the plan price.

## 4. Post-deploy verification

1. Sign up, confirm email, enable TOTP MFA, sign out and back in: the MFA prompt must
   appear before the beacon list loads.
2. Create a beacon with an attached file on each enabled storage backend. Download the
   PDF. Open `/restore` in a private window and restore with the printed shares; the file
   must download and decrypt.
3. Assign one share to a contact; confirm the email arrives (Resend dashboard) and that a
   second assignment is refused unless server custody is enabled.
4. In SQL, set a test beacon's `last_check_in` to 40 days ago and run
   `SELECT check_missed_check_ins_and_alert();` twice: first run warns, a run after the
   grace period releases; the second identical run does nothing.
5. Buy the Lite plan with PayPal sandbox; the billing page must show the plan without
   any client-side write.
6. Confirm `/api/r2-download?key=...` refuses malformed keys and that
   `search_users` returns "permission denied" for a non-admin session.
