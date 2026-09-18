# LightKPR Deployment Checklist

## Pre-Deployment Status
- ✅ **Code Complete**: ~70% (core features working)
- ⚠️ **Configuration Needed**: Critical infrastructure not configured
- ⚠️ **Missing Functions**: 1 critical database function
- ⚠️ **Marketing Alignment**: Some advertised features not implemented

---

## 🚨 CRITICAL - Must Complete Before Any Launch

### 1. Implement Missing Database Function: `trigger_emergency_release()`
**Status**: ❌ NOT IMPLEMENTED
**Location**: Referenced but never defined
**Impact**: Emergency release button will fail
**Time**: 30 minutes

**Action Required**:
- Create migration: `/supabase/migrations/012_create_emergency_release_function.sql`
- Implement function to:
  - Mark secret as revealed
  - Get all assigned contacts
  - Queue notification emails with their shares
  - Log the emergency release action

### 2. Configure PostgreSQL Cron Jobs
**Status**: ❌ NOT CONFIGURED
**Impact**: No automatic check-in reminders or missed check-in alerts
**Time**: 10 minutes

**Steps**:
```sql
-- Run in Supabase SQL Editor
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Check-in reminders (every hour)
SELECT cron.schedule(
  'check-reminders',
  '0 * * * *',
  $$SELECT check_secrets_needing_reminders()$$
);

-- Missed check-in alerts (every 6 hours)
SELECT cron.schedule(
  'missed-checkins',
  '0 */6 * * *',
  $$SELECT check_missed_check_ins_and_alert()$$
);

-- Process notification queue (every 5 minutes)
SELECT cron.schedule(
  'process-notifications',
  '*/5 * * * *',
  $$SELECT process_pending_notifications()$$
);
```

### 3. Configure Resend Email API
**Status**: ❌ NOT CONFIGURED
**Impact**: No emails will be sent
**Time**: 15 minutes

**Steps**:
1. Sign up at [resend.com](https://resend.com)
2. Get API key
3. Add to Supabase Project Settings → Edge Functions → Secrets:
   ```
   RESEND_API_KEY=re_xxxxxxxxxxxxx
   EMAIL_FROM=noreply@yourdomain.com
   ```
4. Deploy edge functions:
   ```bash
   supabase functions deploy send-email
   supabase functions deploy process-notifications
   ```

### 4. Configure Arweave Storage
**Status**: ❌ NOT CONFIGURED
**Impact**: Permanent storage won't work (will use mock mode)
**Time**: 1 hour (with wallet funding) OR 5 minutes (testing mode)

**Option A: Production Mode**
```bash
# Generate wallet
npm install -g arweave
arweave key-create arweave-production-wallet.json

# Fund wallet - buy AR tokens from exchange like Binance
# Send AR to wallet address

# Add to Vercel Environment Variables:
ARWEAVE_WALLET_KEY={"kty":"RSA","n":"...full JSON..."}
ARWEAVE_ENVIRONMENT=production
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
```

**Option B: Testing Mode (Recommended for MVP)**
```bash
# Generate test wallet
arweave key-create arweave-test-wallet.json

# Get free test tokens from Arweave Discord

# Add to Vercel:
ARWEAVE_WALLET_KEY={"kty":"RSA","n":"...full JSON..."}
ARWEAVE_ENVIRONMENT=testing
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
```

### 5. Update Pricing Page - Remove Unimplemented Features
**Status**: ❌ MARKETING MISMATCH
**Impact**: False advertising
**Time**: 15 minutes

**Features to Remove/Update**:
- ❌ "Encrypted video wills and messages" (not implemented)
- ❌ "Custom Check-in Times" (not implemented)
- ⚠️ "Enterprise Cloud Storage" (clarify this means Arweave, not S3)

---

## 🔒 HIGH PRIORITY - Security (Within 2 Weeks)

### 6. Implement Contact Email Verification
**Status**: ❌ NOT IMPLEMENTED
**Impact**: Security risk - shares sent to unverified emails
**Time**: 4 hours

**Implementation**:
- Add `is_verified` and `verification_token` columns to contacts table
- Create edge function to send verification email
- Update UI to show verification status
- Block share assignment to unverified contacts

### 7. Implement Rate Limiting
**Status**: ❌ NOT IMPLEMENTED
**Impact**: Vulnerable to brute-force attacks
**Time**: 6 hours

**Implementation**:
- Login attempts: 5 per 15 minutes per IP
- Password reset: 3 per hour per email
- Consider Upstash Redis or Cloudflare rate limiting

---

## 📊 MEDIUM PRIORITY - Features (Within 1 Month)

### 8. Create Audit Log Viewer UI
**Status**: ❌ UI MISSING (backend ready)
**Impact**: Cannot view audit logs through dashboard
**Time**: 8 hours

**Implementation**:
- Create `/src/components/admin/AuditLogs.tsx`
- Add filtering, pagination, CSV export
- Database functions already exist

### 9. Implement Session Management
**Status**: ❌ NOT IMPLEMENTED
**Impact**: Users cannot manage active sessions
**Time**: 4 hours

**Current State**: Shows "Session management features coming soon"

**Implementation**:
- List active sessions
- Revoke remote sessions
- Session timeout settings

### 10. Complete Emergency Release Email Delivery
**Status**: ⚠️ PARTIAL (UI exists, email delivery missing)
**Impact**: Emergency release won't notify contacts
**Time**: 2 hours (after #1 is complete)

**Implementation**:
- Depends on `trigger_emergency_release()` function
- Email template for emergency share delivery
- Test end-to-end flow

### 11. Add Error Tracking (Sentry)
**Status**: ❌ NOT IMPLEMENTED
**Impact**: Hard to debug production issues
**Time**: 2 hours

**Steps**:
```bash
pnpm add @sentry/react @sentry/vite-plugin

# Configure in src/main.tsx
# Add to Vite config
# Set VITE_SENTRY_DSN environment variable
```

---

## 🎯 OPTIONAL - Nice to Have

### 12. Implement S3 Enterprise Storage
**Status**: ❌ NOT IMPLEMENTED (has TODO in code)
**Recommendation**: ⚠️ **Remove from pricing** - Arweave already provides premium storage
**Time**: 12 hours if you decide to implement

### 13. Implement Video Support
**Status**: ❌ NOT IMPLEMENTED
**Recommendation**: ❌ **Remove from marketing** - Too complex for MVP (20+ hours)

### 14. Implement Custom Check-in Times
**Status**: ❌ NOT IMPLEMENTED
**Recommendation**: ❌ **Remove from pricing** - Complex scheduling (8+ hours)

---

## 📋 Environment Variables Checklist

### Frontend (.env)
```bash
✅ VITE_SUPABASE_URL=https://xxx.supabase.co
✅ VITE_SUPABASE_ANON_KEY=eyJhbGc...
✅ VITE_PAYPAL_CLIENT_ID=xxx
⚠️ VITE_STRIPE_PUBLISHABLE_KEY=pk_xxx  # Optional if using Stripe
⚠️ VITE_STRIPE_LITE_PRICE_ID=price_xxx  # Optional
⚠️ VITE_STRIPE_UNLIMITED_PRICE_ID=price_xxx  # Optional
```

### Supabase Edge Functions (Supabase Dashboard → Edge Functions → Secrets)
```bash
❌ RESEND_API_KEY=re_xxx  # REQUIRED for emails
⚠️ EMAIL_FROM=noreply@yourdomain.com  # Optional
⚠️ STRIPE_SECRET_KEY=sk_xxx  # If using Stripe
⚠️ STRIPE_WEBHOOK_SECRET=whsec_xxx  # If using Stripe webhooks
```

### Vercel API Routes (Vercel Dashboard → Environment Variables)
```bash
❌ ARWEAVE_WALLET_KEY={"kty":"RSA"...}  # REQUIRED for Arweave
❌ ARWEAVE_ENVIRONMENT=production  # or 'testing'
❌ SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...  # REQUIRED for Arweave API
```

---

## 🚀 Launch Strategies

### Strategy A: Minimal Viable Product (4 hours)
**For**: Quick launch, validate market
```
✅ Complete: #1, #2, #3, #5
⚠️ Arweave: Set to testing mode (#4)
✅ Deploy with basic error logging
```
**Result**: Core features work, emails work, limited storage

---

### Strategy B: Secure Launch (14 hours) ⭐ RECOMMENDED
**For**: Production-ready with security
```
✅ Everything in Strategy A
✅ Complete: #4 (production Arweave), #6, #7, #11
```
**Result**: Secure, production-ready, professional

---

### Strategy C: Feature Complete (28 hours)
**For**: Full-featured professional product
```
✅ Everything in Strategy B
✅ Complete: #8, #9, #10
```
**Result**: All marketed features work, admin tools ready

---

## ✅ Testing Checklist Before Launch

### Functional Tests
- [ ] User can create account
- [ ] User can set up 2FA (TOTP)
- [ ] User can create a secret with self-hosted storage
- [ ] User can create a secret with Arweave storage
- [ ] User can add contacts
- [ ] User can assign shares to contacts
- [ ] User can download QR codes
- [ ] User can recover secret from shares
- [ ] User can check in (manually)
- [ ] User receives check-in reminder email
- [ ] User can trigger emergency release
- [ ] Contacts receive shares via email on emergency release
- [ ] User can upgrade to premium (PayPal)
- [ ] User can upgrade to premium (Stripe if configured)
- [ ] Admin can view users
- [ ] Admin can view audit logs

### Email Tests
- [ ] Welcome email sends
- [ ] Check-in reminder sends
- [ ] Missed check-in alert sends
- [ ] Emergency release emails send to all contacts
- [ ] Share assignment notification sends

### Security Tests
- [ ] Rate limiting works on login (if implemented)
- [ ] 2FA cannot be bypassed
- [ ] Secrets are encrypted client-side
- [ ] Server never sees unencrypted secrets
- [ ] Contact emails are verified (if implemented)

### Performance Tests
- [ ] App loads in < 3 seconds
- [ ] Secret creation < 5 seconds
- [ ] QR code generation < 2 seconds
- [ ] Arweave upload completes within 30 seconds

---

## 🎯 Current Status Summary

| Component | Status | Blocker |
|-----------|--------|---------|
| Core Encryption | ✅ Complete | None |
| User Auth | ✅ Complete | None |
| 2FA | ✅ Complete | None |
| Payment (PayPal) | ✅ Complete | None |
| Payment (Stripe) | ✅ Complete | None |
| Database Schema | ✅ Complete | None |
| Edge Functions | ✅ Code Ready | ❌ Resend API not configured |
| Cron Jobs | ✅ Code Ready | ❌ Not scheduled in DB |
| Arweave Storage | ✅ Code Ready | ❌ Wallet not configured |
| Emergency Release | ❌ Incomplete | ❌ Function missing |
| Email Delivery | ✅ Code Ready | ❌ Resend API not configured |
| Contact Verification | ❌ Not Built | None |
| Rate Limiting | ❌ Not Built | None |
| Audit Log UI | ❌ Not Built | None |
| Session Management | ❌ Not Built | None |

**Overall**: 70% complete. **4 hours to MVP**, **14 hours to production-ready**.

---

## 📞 Support Resources

- **Supabase Docs**: https://supabase.com/docs
- **Resend Docs**: https://resend.com/docs
- **Arweave Docs**: https://docs.arweave.org
- **Stripe Docs**: https://stripe.com/docs

---

## 🎉 You're Close!

The heavy lifting is done:
- ✅ Complex cryptography working
- ✅ Database schema complete
- ✅ Payment integrations working
- ✅ Edge functions written
- ✅ UI polished with dark mode

What remains is mostly **configuration** and a few **missing pieces**. Follow this checklist and you'll be live soon!
