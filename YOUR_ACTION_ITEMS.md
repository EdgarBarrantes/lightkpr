# Action Items Required on Your Side

## ✅ Completed (Already Done)
- ✅ Two-Factor Authentication implementation (code complete)
- ✅ Stripe Payment Integration (client-side complete)
- ✅ Fixed pnpm lockfile issue
- ✅ Created comprehensive setup documentation
- ✅ Created Supabase Edge Function templates

## 🔧 Required Actions (You Need to Do These)

### 1. Database Migrations (REQUIRED)

Run these SQL migrations in your Supabase dashboard:

```bash
# Go to: Supabase Dashboard > SQL Editor
# Run these files in order:
1. supabase/migrations/009_add_2fa_support.sql
2. supabase/migrations/010_add_stripe_support.sql
```

**Alternative using CLI:**
```bash
supabase link --project-ref your-project-ref
supabase db push
```

### 2. Environment Variables (REQUIRED)

Create a `.env` file with these values:

```bash
# Required - Get from Supabase dashboard
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Required - Your site URL
VITE_SITE_URL=https://lightkpr.com

# Required - Get from PayPal developer dashboard
VITE_PAYPAL_CLIENT_ID=your-paypal-client-id

# Optional - Only if you want to use Stripe
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key
VITE_STRIPE_LITE_PRICE_ID=price_your_lite_price_id
VITE_STRIPE_UNLIMITED_PRICE_ID=price_your_unlimited_price_id
```

### 3. Stripe Setup (OPTIONAL - Only if using Stripe)

If you want to enable Stripe credit card payments:

#### A. Create Stripe Account
1. Sign up at https://dashboard.stripe.com/register
2. Get your API keys from: Developers > API Keys

#### B. Create Products
1. Go to: https://dashboard.stripe.com/products
2. Create "Lite" product: $29.00 one-time
3. Create "Unlimited" product: $99.00/year recurring
4. Copy the Price IDs (start with `price_`)

#### C. Deploy Supabase Edge Functions
```bash
# Set secrets
supabase secrets set STRIPE_SECRET_KEY=sk_test_your_secret_key
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
supabase secrets set SITE_URL=https://lightkpr.com

# Deploy functions
supabase functions deploy create-payment-intent
supabase functions deploy create-subscription
supabase functions deploy cancel-subscription
supabase functions deploy create-portal-session
supabase functions deploy stripe-webhook
```

#### D. Configure Stripe Webhooks
1. Go to: https://dashboard.stripe.com/webhooks
2. Add endpoint: `https://your-project.supabase.co/functions/v1/stripe-webhook`
3. Select events:
   - payment_intent.succeeded
   - payment_intent.payment_failed
   - customer.subscription.created
   - customer.subscription.updated
   - customer.subscription.deleted
4. Copy webhook signing secret
5. Add to Supabase secrets: `supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...`

### 4. Test Everything

#### Test 2FA:
1. Go to Account Settings > Security
2. Set up authenticator app (scan QR code)
3. Register a security key (if you have one)
4. Download backup codes

#### Test Payments:
1. Go to Pricing page
2. Select a plan
3. For PayPal: Use PayPal sandbox
4. For Stripe: Use test card `4242 4242 4242 4242`
5. Verify subscription appears in Billing page

### 5. Production Deployment

When ready for production:

1. **Switch to live Stripe keys**:
   - Use `pk_live_...` instead of `pk_test_...`
   - Use `sk_live_...` instead of `sk_test_...`

2. **Update environment variables** in:
   - Vercel (or your hosting provider)
   - Supabase secrets

3. **Update webhook endpoint** in Stripe to production URL

4. **Enable 2FA on your account** before rolling out to users

## 📚 Documentation

Full setup guide available in: `SETUP_GUIDE.md`

This includes:
- Detailed step-by-step instructions
- Troubleshooting guide
- Testing procedures
- Code examples
- Links to external resources

## 🚀 Quick Start (Minimum to Get Running)

If you just want to test locally:

1. **Run migrations** (step 1 above)
2. **Create .env file** with Supabase credentials (step 2 above)
3. **Install dependencies**: `pnpm install`
4. **Start dev server**: `pnpm dev`
5. **Test 2FA** in Security Settings
6. **Test PayPal payment** (Stripe optional)

## ❓ Questions or Issues?

- Check `SETUP_GUIDE.md` for detailed troubleshooting
- Review browser console for errors
- Check Supabase logs: Dashboard > Logs
- Verify environment variables are set correctly

## 📝 Notes

- **2FA works immediately** after running migration 009
- **Stripe is optional** - PayPal will work without it
- **Edge Functions are only needed for Stripe** payments
- All client-side code is already implemented and committed
