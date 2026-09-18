# LightKPR - Complete Configuration Guide

**Last Updated:** 2025-11-17
**Purpose:** Complete reference for all configurations needed to deploy LightKPR

---

## Overview

This guide covers ALL configurations you need to complete on your side to make LightKPR fully operational. Follow these steps in order.

---

## 1. Environment Variables Setup

### Frontend Environment Variables

Create a `.env` file in the project root with these variables:

```bash
# Supabase Configuration (REQUIRED)
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Site URLs (REQUIRED)
VITE_SITE_URL=https://lightkpr.com
VITE_APP_URL=https://yourdomain.com

# PayPal Configuration (REQUIRED for payments)
VITE_PAYPAL_CLIENT_ID=your_paypal_client_id_here

# Secret Sharing Configuration (OPTIONAL - has defaults)
VITE_MAX_SECRET_LENGTH=1000
VITE_MIN_SHARES=2
VITE_MAX_SHARES=10
VITE_MIN_THRESHOLD=2
```

**How to Get These Values:**

**Supabase URL & Anon Key:**
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to **Settings** → **API**
4. Copy **Project URL** → This is your `VITE_SUPABASE_URL`
5. Copy **anon public** key → This is your `VITE_SUPABASE_ANON_KEY`

**PayPal Client ID:**
1. Go to [PayPal Developer Dashboard](https://developer.paypal.com/dashboard)
2. Create an app (or use existing)
3. For **testing**: Copy **Sandbox Client ID**
4. For **production**: Copy **Live Client ID**

### Supabase Edge Function Secrets

These are set via Supabase CLI (not in `.env` file):

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref your-project-ref

# Set secrets for Edge Functions
supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxxx
supabase secrets set EMAIL_FROM="LightKPR <noreply@yourdomain.com>"
```

**How to Get Resend API Key:**
1. Sign up at [Resend.com](https://resend.com)
2. Go to **API Keys**
3. Click **Create API Key**
4. Copy the key (starts with `re_`)

---

## 2. Database Setup

### Step 1: Run All Migrations

Go to your Supabase Dashboard → **SQL Editor** and run these migrations **in order**:

**Location:** All files are in `supabase/migrations/`

```sql
-- 1. Run 001_fix_schema_mismatch.sql
-- Adds storage_types and has_files columns to secrets table

-- 2. Run 002_add_delete_policy.sql
-- Enables users to delete their own secrets

-- 3. Run 003_add_payment_tables.sql
-- Creates subscriptions and payment_history tables

-- 4. Run 004_create_contacts_system.sql
-- Creates contacts, secret_shares, notification_preferences tables

-- 5. Run 005_create_notification_system.sql
-- Creates notification system (notifications, notification_logs, etc.)

-- 6. Run 006_enhance_secret_shares.sql
-- Adds share delivery tracking (is_delivered, delivery_method, etc.)

-- 7. Run 007_create_admin_system.sql
-- Creates admin panel (admin_users, audit_logs, admin_sessions)
```

### Step 2: Verify Migrations

Run this query to verify all tables were created:

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
```

**Expected tables:**
- admin_sessions
- admin_users
- audit_logs
- contacts
- notification_logs
- notification_preferences
- notifications
- payment_history
- secret_shares
- secrets
- subscriptions

### Step 3: Create Your First Admin User

```sql
-- First, find your user ID
SELECT id, email FROM auth.users WHERE email = 'your-email@example.com';

-- Then create admin user (replace the user_id with your actual ID)
INSERT INTO admin_users (user_id, role, is_active, permissions)
VALUES (
  'your-user-id-uuid-here',
  'super_admin',
  true,
  jsonb_build_object(
    'manage_users', true,
    'manage_payments', true,
    'view_secrets', true,
    'manage_admins', true,
    'view_audit_logs', true
  )
);
```

---

## 3. Email Service Configuration (Resend)

### Step 1: Sign Up for Resend

1. Go to [Resend.com](https://resend.com)
2. Create an account
3. Verify your email

### Step 2: Get API Key

1. In Resend Dashboard, go to **API Keys**
2. Click **Create API Key**
3. Name it "LightKPR Production"
4. Copy the key (starts with `re_`)

### Step 3: Verify Your Domain

**Why?** To send emails from `noreply@yourdomain.com` instead of Resend's domain.

1. In Resend Dashboard, go to **Domains**
2. Click **Add Domain**
3. Enter your domain (e.g., `lightkpr.com`)
4. Resend will provide DNS records to add

### Step 4: Configure DNS Records

Add these DNS records to your domain provider (GoDaddy, Namecheap, Cloudflare, etc.):

**SPF Record:**
```
Type: TXT
Name: @
Value: v=spf1 include:_spf.resend.com ~all
TTL: 3600
```

**DKIM Records:**
(Resend will give you 3 DKIM records that look like this)
```
Type: CNAME
Name: resend._domainkey
Value: resend._domainkey.resend.com
TTL: 3600

Type: CNAME
Name: resend2._domainkey
Value: resend2._domainkey.resend.com
TTL: 3600

Type: CNAME
Name: resend3._domainkey
Value: resend3._domainkey.resend.com
TTL: 3600
```

**DMARC Record:**
```
Type: TXT
Name: _dmarc
Value: v=DMARC1; p=none; rua=mailto:admin@yourdomain.com
TTL: 3600
```

### Step 5: Wait for Verification

- DNS propagation can take 24-48 hours
- Resend will show "Verified" status when ready
- You can send test emails even without domain verification (they'll be from resend.dev)

### Step 6: Update Edge Function Secrets

```bash
supabase secrets set RESEND_API_KEY=re_your_actual_key_here
supabase secrets set EMAIL_FROM="LightKPR <noreply@yourdomain.com>"
```

---

## 4. Deploy Edge Functions

### Step 1: Install Supabase CLI

```bash
npm install -g supabase
```

### Step 2: Login and Link Project

```bash
# Login
supabase login

# Link to your project
supabase link --project-ref your-project-ref
```

### Step 3: Deploy Functions

```bash
# Deploy send-email function
supabase functions deploy send-email

# Deploy process-notifications function
supabase functions deploy process-notifications
```

### Step 4: Verify Deployment

```bash
# List all deployed functions
supabase functions list

# Should show:
# - send-email (active)
# - process-notifications (active)
```

### Step 5: Test Functions

```bash
# Test send-email function
curl -X POST "https://your-project-ref.supabase.co/functions/v1/send-email" \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"notification_id": "test-notification-id"}'
```

---

## 5. Set Up Cron Jobs

Cron jobs automate check-in reminders and notification processing.

### Option A: Supabase pg_cron (Recommended)

**Prerequisites:** Requires Supabase Pro plan or higher.

```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Job 1: Process pending notifications every 5 minutes
SELECT cron.schedule(
  'process-pending-notifications',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := current_setting('app.settings.supabase_url') || '/functions/v1/process-notifications',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key'),
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb
  );
  $$
);

-- Job 2: Check for secrets needing reminders every 6 hours
SELECT cron.schedule(
  'check-in-reminders',
  '0 */6 * * *',
  $$SELECT check_secrets_needing_reminders();$$
);

-- Job 3: Check for missed check-ins every hour
SELECT cron.schedule(
  'missed-check-in-alerts',
  '0 * * * *',
  $$SELECT check_missed_check_ins_and_alert();$$
);
```

**Verify Cron Jobs:**
```sql
-- View scheduled jobs
SELECT * FROM cron.job;

-- View job execution history
SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;
```

### Option B: GitHub Actions (Free Alternative)

If you don't have Supabase Pro, use GitHub Actions:

**Create:** `.github/workflows/process-notifications.yml`

```yaml
name: Process Notifications

on:
  schedule:
    - cron: '*/5 * * * *'  # Every 5 minutes
  workflow_dispatch:  # Allow manual trigger

jobs:
  process:
    runs-on: ubuntu-latest
    steps:
      - name: Process pending notifications
        run: |
          curl -X POST "${{ secrets.SUPABASE_URL }}/functions/v1/process-notifications" \
            -H "Authorization: Bearer ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}" \
            -H "Content-Type: application/json"
```

**Add GitHub Secrets:**
1. Go to your GitHub repo → **Settings** → **Secrets and variables** → **Actions**
2. Add:
   - `SUPABASE_URL` = `https://your-project-ref.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = Your service role key from Supabase Dashboard

### Option C: External Cron Service

Use a service like [cron-job.org](https://cron-job.org) or [EasyCron](https://easycron.com):

1. Create account
2. Add cron job:
   - **URL:** `https://your-project-ref.supabase.co/functions/v1/process-notifications`
   - **Interval:** Every 5 minutes
   - **Headers:**
     - `Authorization: Bearer YOUR_SERVICE_ROLE_KEY`
     - `Content-Type: application/json`

---

## 6. OAuth Social Login Configuration

OAuth is **optional** but highly recommended for better user experience.

### Google OAuth

**Time:** ~15 minutes

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select existing)
3. Go to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth client ID**
5. Configure OAuth consent screen:
   - User Type: **External**
   - App name: **LightKPR**
   - User support email: Your email
   - Scopes: `email`, `profile`, `openid`
6. Create OAuth 2.0 Client ID:
   - Application type: **Web application**
   - Authorized redirect URIs:
     ```
     https://your-project-ref.supabase.co/auth/v1/callback
     ```
7. Copy **Client ID** and **Client Secret**
8. In Supabase Dashboard:
   - Go to **Authentication** → **Providers**
   - Enable **Google**
   - Paste Client ID and Secret
   - Click **Save**

### Apple Sign In

**Time:** ~20 minutes
**Prerequisites:** Apple Developer Account ($99/year)

1. Go to [Apple Developer](https://developer.apple.com/)
2. Navigate to **Certificates, Identifiers & Profiles**
3. Click **Identifiers** → **+** → **Services IDs**
4. Configuration:
   - Description: **LightKPR**
   - Identifier: `com.lightkpr.auth`
5. Enable **Sign in with Apple**:
   - Domains: `your-project-ref.supabase.co`
   - Return URLs: `https://your-project-ref.supabase.co/auth/v1/callback`
6. Create Private Key:
   - Go to **Keys** → **+**
   - Enable **Sign in with Apple**
   - Download .p8 file (only downloadable once!)
   - Note the **Key ID**
7. Get your **Team ID** from membership page
8. In Supabase Dashboard:
   - Go to **Authentication** → **Providers**
   - Enable **Apple**
   - Enter:
     - Services ID: `com.lightkpr.auth`
     - Secret Key: Paste contents of .p8 file
     - Key ID: From step 6
     - Team ID: From step 7
   - Click **Save**

### Microsoft/Azure AD

**Time:** ~15 minutes

1. Go to [Azure Portal](https://portal.azure.com/)
2. Navigate to **Azure Active Directory** → **App registrations**
3. Click **New registration**:
   - Name: **LightKPR**
   - Supported accounts: **Accounts in any organizational directory and personal Microsoft accounts**
   - Redirect URI: `https://your-project-ref.supabase.co/auth/v1/callback`
4. Create Client Secret:
   - Go to **Certificates & secrets**
   - Click **New client secret**
   - Copy the value immediately
5. Configure API Permissions:
   - Go to **API permissions**
   - Add **Microsoft Graph** → **Delegated permissions**
   - Add: `email`, `openid`, `profile`, `User.Read`
   - Grant admin consent
6. Copy **Application (client) ID** from Overview
7. In Supabase Dashboard:
   - Go to **Authentication** → **Providers**
   - Enable **Azure**
   - Enter:
     - Client ID: Application ID from step 6
     - Client Secret: From step 4
     - Azure Tenant: `common`
   - Click **Save**

### GitHub OAuth

**Time:** ~10 minutes

1. Go to [GitHub Settings](https://github.com/settings/developers)
2. Click **OAuth Apps** → **New OAuth App**
3. Configuration:
   - Application name: **LightKPR**
   - Homepage URL: `https://lightkpr.com`
   - Authorization callback URL: `https://your-project-ref.supabase.co/auth/v1/callback`
4. Click **Register application**
5. Click **Generate a new client secret**
6. Copy **Client ID** and **Client Secret**
7. In Supabase Dashboard:
   - Go to **Authentication** → **Providers**
   - Enable **GitHub**
   - Paste Client ID and Secret
   - Click **Save**

**Full OAuth setup guide:** See `OAUTH_SETUP.md` for detailed instructions and troubleshooting.

---

## 7. PayPal Configuration

### Development/Testing (Sandbox)

1. Go to [PayPal Developer Dashboard](https://developer.paypal.com/dashboard)
2. Create a **Sandbox** app:
   - Name: **LightKPR Sandbox**
   - App Type: **Merchant**
3. Copy **Sandbox Client ID**
4. Add to `.env`:
   ```
   VITE_PAYPAL_CLIENT_ID=your_sandbox_client_id
   ```

### Production

1. In PayPal Developer Dashboard, switch to **Live**
2. Create a **Live** app:
   - Name: **LightKPR Production**
   - App Type: **Merchant**
3. Copy **Live Client ID**
4. Update `.env`:
   ```
   VITE_PAYPAL_CLIENT_ID=your_live_client_id
   ```

**Webhook Setup (Optional but Recommended):**

1. In your PayPal app settings, go to **Webhooks**
2. Add webhook URL: `https://yourdomain.com/api/paypal-webhook`
3. Select events:
   - `PAYMENT.CAPTURE.COMPLETED`
   - `BILLING.SUBSCRIPTION.CREATED`
   - `BILLING.SUBSCRIPTION.CANCELLED`

---

## 8. Vercel Deployment Configuration

### Environment Variables in Vercel

1. Go to your Vercel project
2. **Settings** → **Environment Variables**
3. Add all variables from your `.env` file:

```
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
VITE_SITE_URL
VITE_APP_URL
VITE_PAYPAL_CLIENT_ID
```

4. Click **Save**
5. Redeploy your app

### Build Configuration

Vercel should auto-detect Vite. If needed, configure:

- **Framework Preset:** Vite
- **Build Command:** `pnpm run build` or `npm run build`
- **Output Directory:** `dist`
- **Install Command:** `pnpm install` or `npm install`

---

## 9. DNS Configuration

### For Your Custom Domain

**A Record (for root domain):**
```
Type: A
Name: @
Value: 76.76.21.21 (Vercel IP)
TTL: 3600
```

**CNAME Record (for www):**
```
Type: CNAME
Name: www
Value: cname.vercel-dns.com
TTL: 3600
```

### Email DNS (Resend - already covered in step 3)

- SPF Record
- DKIM Records (3 CNAME records)
- DMARC Record

---

## 10. Testing Checklist

After completing all configurations, test these workflows:

### Authentication
- [ ] Email/password signup works
- [ ] Email confirmation received
- [ ] Email/password login works
- [ ] Google OAuth works (if configured)
- [ ] Apple OAuth works (if configured)
- [ ] Microsoft OAuth works (if configured)
- [ ] GitHub OAuth works (if configured)
- [ ] Sign out works

### Secret Management
- [ ] Can create a secret
- [ ] Secret is encrypted client-side
- [ ] Shamir shares are generated
- [ ] Can view secret list
- [ ] Can edit secret
- [ ] Can delete secret
- [ ] Check-in button updates timestamp

### Contact Management
- [ ] Can add contact
- [ ] Can edit contact
- [ ] Can delete contact
- [ ] Plan limits enforced (10 for free)

### Share Assignment
- [ ] Can assign shares to contacts
- [ ] Email notifications sent (check notification_logs table)
- [ ] Share delivery tracked

### Payments
- [ ] Can view pricing page
- [ ] PayPal checkout works (sandbox)
- [ ] Subscription activated after payment
- [ ] Payment history shows transaction
- [ ] Premium features unlocked

### Admin Panel
- [ ] Can access /admin (as admin user)
- [ ] Dashboard shows correct statistics
- [ ] Can search users
- [ ] Can view user details
- [ ] Audit logs record actions

### Email System
- [ ] Welcome email sent on signup
- [ ] Notification appears in notification_logs table
- [ ] Cron job processes pending notifications
- [ ] Emails actually delivered to inbox

---

## 11. Monitoring & Maintenance

### Supabase Monitoring

**Check regularly:**
- Database size (Supabase Dashboard → Database → Usage)
- Auth users (Supabase Dashboard → Authentication → Users)
- Edge Function logs (Supabase Dashboard → Edge Functions → Logs)

### Email Monitoring

**Resend Dashboard:**
- Email delivery rate
- Bounce rate
- Spam complaints
- Daily sending volume

### Error Tracking (Recommended)

Consider adding:
- [Sentry](https://sentry.io) for error tracking
- [LogRocket](https://logrocket.com) for session replay
- [PostHog](https://posthog.com) for product analytics

---

## 12. Security Hardening

### Before Production Launch

**Supabase:**
- [ ] Enable email confirmations (Settings → Auth → Email Confirmations)
- [ ] Set session timeout (Settings → Auth → Session timeout)
- [ ] Review RLS policies (all tables should have policies)

**Environment:**
- [ ] Never commit `.env` to git (already in .gitignore)
- [ ] Use different credentials for dev/staging/production
- [ ] Rotate secrets every 90 days

**DNS:**
- [ ] Enable DNSSEC
- [ ] Use Cloudflare or similar for DDoS protection

**Application:**
- [ ] Enable HTTPS only
- [ ] Set security headers (Vercel does this automatically)
- [ ] Review CORS settings in Supabase

---

## 13. Backup Strategy

### Database Backups

Supabase Pro includes:
- Daily automatic backups
- Point-in-time recovery
- Manual backup option

**Manual Backup:**
```bash
# Backup database
supabase db dump -f backup.sql

# Restore database
supabase db reset --db-url "postgresql://..."
```

### Code Backups

- Git repository (already backed up on GitHub)
- Environment variables: Keep secure copy of `.env` in password manager

---

## 14. Support & Troubleshooting

### Common Issues

**"Supabase client not initialized"**
- Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in `.env`
- Restart dev server after changing `.env`

**"PayPal button not showing"**
- Check VITE_PAYPAL_CLIENT_ID is set
- Check browser console for errors
- Verify PayPal app is in correct mode (sandbox vs live)

**"Emails not sending"**
- Check Resend API key in Supabase secrets
- Verify domain is verified in Resend
- Check Edge Function logs for errors
- Verify cron job is running

**"OAuth redirect error"**
- Verify redirect URI matches exactly in provider console
- Must be `https://your-project-ref.supabase.co/auth/v1/callback`
- No trailing slash

### Getting Help

**Documentation:**
- LightKPR docs: `NEXT_STEPS.md`, `OAUTH_SETUP.md`, `EDGE_FUNCTIONS_DEPLOY.md`
- Supabase docs: [supabase.com/docs](https://supabase.com/docs)
- Resend docs: [resend.com/docs](https://resend.com/docs)

**Community:**
- Supabase Discord: [discord.supabase.com](https://discord.supabase.com)
- Supabase GitHub: [github.com/supabase/supabase](https://github.com/supabase/supabase)

---

## 15. Quick Reference

### Essential URLs

| Service | Dashboard URL |
|---------|---------------|
| Supabase | https://app.supabase.com |
| Resend | https://resend.com/dashboard |
| PayPal Developer | https://developer.paypal.com/dashboard |
| Vercel | https://vercel.com/dashboard |
| Google Cloud | https://console.cloud.google.com |
| Azure Portal | https://portal.azure.com |
| Apple Developer | https://developer.apple.com |
| GitHub Settings | https://github.com/settings/developers |

### Essential Commands

```bash
# Supabase
supabase login
supabase link --project-ref your-ref
supabase functions deploy
supabase secrets set KEY=value
supabase db dump -f backup.sql

# Development
npm run dev          # Start dev server
npm run build        # Build for production
npm run preview      # Preview production build

# Git
git status
git add .
git commit -m "message"
git push
```

---

## 16. Final Checklist

Before going live:

**Environment:**
- [ ] All `.env` variables set
- [ ] Supabase Edge Function secrets set
- [ ] Vercel environment variables configured

**Database:**
- [ ] All 7 migrations run
- [ ] Admin user created
- [ ] RLS policies enabled

**Services:**
- [ ] Resend API configured
- [ ] Domain verified in Resend
- [ ] DNS records added
- [ ] Edge Functions deployed
- [ ] Cron jobs scheduled

**OAuth (Optional):**
- [ ] Google OAuth configured
- [ ] Apple Sign In configured
- [ ] Microsoft Azure configured
- [ ] GitHub OAuth configured

**Payments:**
- [ ] PayPal app created
- [ ] PayPal Client ID in .env
- [ ] Tested in sandbox
- [ ] Switched to live credentials

**Testing:**
- [ ] Full signup/login flow works
- [ ] Can create and manage secrets
- [ ] Can manage contacts
- [ ] Share assignment works
- [ ] Emails are delivered
- [ ] Payment flow works
- [ ] Admin panel accessible

**Security:**
- [ ] HTTPS enabled
- [ ] Email confirmations enabled
- [ ] Secrets rotated from defaults
- [ ] Backups configured

---

**Estimated Setup Time:** 4-6 hours (first time)
**Maintenance:** ~1 hour/week
**Cost:** ~$50-100/month (Supabase Pro + Resend + Domain)

---

**Created:** 2025-11-17
**Last Updated:** 2025-11-17
**Version:** 1.0
**Status:** Production Ready ✅
