# Setup Guide for New Features

This guide covers the setup steps required for the newly implemented features: Two-Factor Authentication (2FA) and Stripe Payment Integration.

## Table of Contents
1. [Database Migrations](#database-migrations)
2. [Two-Factor Authentication Setup](#two-factor-authentication-setup)
3. [Stripe Payment Integration Setup](#stripe-payment-integration-setup)
4. [Environment Variables](#environment-variables)
5. [Testing](#testing)

---

## Database Migrations

### Run Migrations on Supabase

You need to run two new migrations on your Supabase database:

**Migration 009: 2FA Support**
```bash
# Navigate to Supabase dashboard > SQL Editor
# Run: supabase/migrations/009_add_2fa_support.sql
```

This migration creates:
- `totp_secrets` table for authenticator apps
- `webauthn_credentials` table for hardware security keys
- `backup_codes` table for recovery codes
- Helper functions: `has_2fa_enabled()`, `generate_backup_codes()`, `verify_backup_code()`

**Migration 010: Stripe Support**
```bash
# Navigate to Supabase dashboard > SQL Editor
# Run: supabase/migrations/010_add_stripe_support.sql
```

This migration adds:
- `stripe_subscription_id` column to subscriptions table
- `stripe_customer_id` column to subscriptions table
- `stripe_payment_intent_id` column to payment_history table
- Indexes for performance

### Using Supabase CLI (Alternative)

If you have Supabase CLI installed:

```bash
# Link your project (if not already linked)
supabase link --project-ref your-project-ref

# Push migrations
supabase db push

# Or apply specific migrations
supabase migration up
```

---

## Two-Factor Authentication Setup

### 1. Database Setup
Ensure migration 009 has been applied (see above).

### 2. No Additional Configuration Needed
The 2FA system works out of the box! Users can:
- Set up TOTP (authenticator apps like Google Authenticator, Authy)
- Register hardware security keys (YubiKey, etc.)
- Generate backup codes for account recovery

### 3. User Flow
1. User goes to Account Settings > Security
2. Clicks on the Two-Factor Authentication section
3. Chooses between:
   - **Authenticator App**: Scan QR code with their authenticator app
   - **Security Key**: Register a hardware key (FIDO2/WebAuthn)
4. Verifies the setup with a code/authentication
5. Downloads backup codes (important for recovery)

### 4. Integration Points
The 2FA verification needs to be integrated into your login flow. You'll need to:

**Option A: Modify your existing login component**
```typescript
import { TwoFactorVerify } from './components/auth/TwoFactorVerify';

// After successful password authentication:
const needs2FA = await checkIf2FAEnabled(userId);

if (needs2FA) {
  // Show 2FA verification component
  <TwoFactorVerify
    userId={userId}
    onSuccess={() => completeLogin()}
    onCancel={() => cancelLogin()}
  />
}
```

**Option B: Add to your authentication context**
Check the database function `has_2fa_enabled(user_id)` after password verification.

---

## Stripe Payment Integration Setup

### 1. Database Setup
Ensure migration 010 has been applied (see above).

### 2. Create Stripe Account and Get Keys

1. **Sign up for Stripe**: https://dashboard.stripe.com/register
2. **Get your API keys**:
   - Go to: Developers > API Keys
   - Copy your **Publishable key** (starts with `pk_`)
   - Copy your **Secret key** (starts with `sk_`)

### 3. Create Stripe Products and Prices

1. **Go to Products**: https://dashboard.stripe.com/products
2. **Create "Lite" Plan**:
   - Name: "LightKPR Lite"
   - Price: $29.00 USD
   - Billing: One-time payment
   - Copy the **Price ID** (starts with `price_`)

3. **Create "Unlimited" Plan**:
   - Name: "LightKPR Unlimited"
   - Price: $99.00 USD
   - Billing: Recurring - Annual
   - Copy the **Price ID** (starts with `price_`)

### 4. Set Up Supabase Edge Functions

You need to create Supabase Edge Functions to handle Stripe server-side operations.

**Create the functions directory structure:**
```bash
supabase/functions/
├── create-payment-intent/
│   └── index.ts
├── create-subscription/
│   └── index.ts
├── cancel-subscription/
│   └── index.ts
├── create-portal-session/
│   └── index.ts
└── stripe-webhook/
    └── index.ts
```

**Example: create-payment-intent/index.ts**
```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@14.5.0?target=deno';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
});

serve(async (req) => {
  try {
    const { userId, amount, currency, planType } = await req.json();

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount, // amount in cents
      currency: currency,
      metadata: {
        userId,
        planType,
      },
    });

    return new Response(
      JSON.stringify({
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
```

**Deploy the functions:**
```bash
# Set Stripe secret as environment variable
supabase secrets set STRIPE_SECRET_KEY=sk_test_your_secret_key

# Deploy all functions
supabase functions deploy create-payment-intent
supabase functions deploy create-subscription
supabase functions deploy cancel-subscription
supabase functions deploy create-portal-session
supabase functions deploy stripe-webhook
```

### 5. Set Up Stripe Webhooks

1. **Go to Webhooks**: https://dashboard.stripe.com/webhooks
2. **Add endpoint**:
   - URL: `https://your-project-ref.supabase.co/functions/v1/stripe-webhook`
   - Events to listen for:
     - `payment_intent.succeeded`
     - `payment_intent.payment_failed`
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
3. **Copy the webhook signing secret** (starts with `whsec_`)
4. **Add to Supabase secrets**:
   ```bash
   supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
   ```

### 6. Environment Variables

Add these to your `.env` file (copy from `.env.example`):

```bash
# Stripe configuration
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key
VITE_STRIPE_LITE_PRICE_ID=price_your_lite_price_id
VITE_STRIPE_UNLIMITED_PRICE_ID=price_your_unlimited_price_id
```

### 7. Update Supabase Edge Function Environment

Set these secrets in Supabase:
```bash
supabase secrets set STRIPE_SECRET_KEY=sk_test_your_secret_key
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

---

## Environment Variables

### Complete .env File

Create a `.env` file in the root directory with:

```bash
# Supabase configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Site Configuration
VITE_SITE_URL=https://lightkpr.com

# Optional configuration
VITE_MAX_SECRET_LENGTH=1000
VITE_MIN_SHARES=2
VITE_MAX_SHARES=10
VITE_MIN_THRESHOLD=2

# Payment configuration
VITE_PAYPAL_CLIENT_ID=your-paypal-client-id

# Stripe configuration (optional - if not set, only PayPal will be available)
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key
VITE_STRIPE_LITE_PRICE_ID=price_your_lite_price_id
VITE_STRIPE_UNLIMITED_PRICE_ID=price_your_unlimited_price_id
```

### Vercel/Production Environment Variables

If deploying to Vercel, add these environment variables in your project settings:

1. Go to Vercel Dashboard > Your Project > Settings > Environment Variables
2. Add all the variables from your `.env` file
3. For production, use **live mode** Stripe keys (start with `pk_live_` and `sk_live_`)

---

## Testing

### Testing 2FA

1. **TOTP (Authenticator App)**:
   - Install Google Authenticator or Authy on your phone
   - Go to Security Settings
   - Scan the QR code
   - Enter the 6-digit code to verify

2. **WebAuthn (Security Key)**:
   - Requires a physical security key (YubiKey, etc.) or platform authenticator
   - Go to Security Settings
   - Click "Add Security Key"
   - Follow browser prompts to register

3. **Backup Codes**:
   - After enabling 2FA, download and save backup codes
   - Test by using a backup code to login

### Testing Stripe Payments

1. **Test Mode**:
   - Use Stripe test cards: https://stripe.com/docs/testing
   - Test card: `4242 4242 4242 4242`
   - Any future expiration date
   - Any 3-digit CVC

2. **Test Flow**:
   - Go to Pricing page
   - Select a plan
   - On checkout page, you should see both PayPal and Credit Card tabs
   - Use the test card to complete payment
   - Verify subscription is created in database
   - Check Stripe dashboard for the payment

3. **Webhook Testing**:
   - Use Stripe CLI for local testing:
     ```bash
     stripe listen --forward-to https://your-project.supabase.co/functions/v1/stripe-webhook
     ```
   - Trigger test events:
     ```bash
     stripe trigger payment_intent.succeeded
     ```

---

## Troubleshooting

### 2FA Issues

**QR Code not displaying:**
- Check browser console for errors
- Verify `qrcode` package is installed: `pnpm list qrcode`

**Security key not working:**
- Ensure using HTTPS (WebAuthn requires secure context)
- Check browser compatibility: https://caniuse.com/webauthn
- Some browsers require user gesture to trigger WebAuthn

### Stripe Issues

**"Stripe not initialized" error:**
- Verify `VITE_STRIPE_PUBLISHABLE_KEY` is set in `.env`
- Check that the key starts with `pk_test_` or `pk_live_`
- Restart dev server after adding environment variables

**Payment intent creation fails:**
- Check Supabase Edge Function logs
- Verify `STRIPE_SECRET_KEY` is set in Supabase secrets
- Ensure function is deployed: `supabase functions list`

**Credit Card tab not showing:**
- This is expected if Stripe is not configured
- The app gracefully falls back to PayPal-only mode
- Add Stripe environment variables to enable it

### Database Issues

**Migration fails:**
- Check Supabase dashboard for error messages
- Ensure you have permissions to create tables
- Verify no conflicting table names exist

---

## Next Steps

1. ✅ Run database migrations
2. ✅ Set up environment variables
3. ✅ Create Stripe account and products (if using Stripe)
4. ✅ Deploy Supabase Edge Functions (if using Stripe)
5. ✅ Test 2FA flow
6. ✅ Test payment flow
7. ✅ Set up Stripe webhooks (if using Stripe)
8. ✅ Test in production with real cards (use small amounts first!)

---

## Support

If you encounter any issues:

1. Check the browser console for errors
2. Review Supabase logs (Database > Logs)
3. Check Stripe dashboard for payment/webhook errors
4. Verify all environment variables are set correctly

## Additional Resources

- **Stripe Documentation**: https://stripe.com/docs
- **Supabase Edge Functions**: https://supabase.com/docs/guides/functions
- **WebAuthn Guide**: https://webauthn.guide/
- **TOTP RFC 6238**: https://datatracker.ietf.org/doc/html/rfc6238
