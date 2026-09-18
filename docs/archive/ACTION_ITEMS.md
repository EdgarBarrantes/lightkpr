# LightKPR - Action Items for Remaining Features

## Status After Rebase
✅ **Rebased from master** - Branch now includes:
- Arweave integration (IMPLEMENTED!)
- Stripe payment integration (IMPLEMENTED!)
- 2FA authentication (IMPLEMENTED!)
- Dark mode polish (COMPLETED!)

---

## 🎉 MAJOR WINS - Already Implemented

### ✅ Arweave Permanent Storage (DONE!)
- Server-side upload via Vercel Edge Functions
- Production and testing environment support
- File download from Arweave gateway
- UI integration with "Arweave" badge
- **Status**: Fully functional, just needs configuration

### ✅ Stripe Payment Integration (DONE!)
- Complete Stripe Elements integration
- Subscription management
- Webhook handling
- Side-by-side with PayPal
- **Status**: Ready for production

### ✅ 2FA Authentication (DONE!)
- TOTP support
- WebAuthn/Passkey support
- Backup codes
- **Status**: Fully functional

---

## 🚨 CRITICAL - Must Do Before Launch

### 1. Configure Cron Jobs (HIGHEST PRIORITY)
**Impact**: Enables automated check-in system
**Effort**: 30 minutes
**Complexity**: Low (just configuration)

**Steps**:
```sql
-- Run in Supabase SQL Editor
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Check-in reminders (every hour)
SELECT cron.schedule(
  'check-reminders',
  '0 * * * *',
  'SELECT check_secrets_needing_reminders()'
);

-- Missed check-in alerts (every 6 hours)
SELECT cron.schedule(
  'missed-checkins',
  '0 */6 * * *',
  'SELECT check_missed_check_ins_and_alert()'
);

-- Process notification queue (every 5 minutes)
SELECT cron.schedule(
  'process-notifications',
  '*/5 * * * *',
  'SELECT process_pending_notifications()'
);
```

**Files**: All database functions already exist in migrations
**Dependencies**: None
**Recommendation**: ⭐ **DO IMMEDIATELY**

---

### 2. Configure Resend Email API
**Impact**: Enables all email notifications
**Effort**: 15 minutes
**Complexity**: Low (just configuration)

**Steps**:
1. Sign up at resend.com
2. Add these to Supabase secrets:
   ```
   RESEND_API_KEY=re_xxxxx
   EMAIL_FROM=noreply@lightkpr.com
   ```
3. Deploy edge functions: `send-email`, `process-notifications`

**Files**: Edge functions already exist in `/supabase/functions/`
**Dependencies**: None
**Recommendation**: ⭐ **DO IMMEDIATELY**

---

### 3. Configure Arweave Wallet
**Impact**: Enables permanent storage feature
**Effort**: 1 hour
**Complexity**: Medium (wallet setup + funding)

**Steps**:
1. Generate production wallet:
   ```bash
   npm install -g arweave
   arweave key-create production-wallet.json
   ```
2. Fund wallet (buy AR tokens from exchange)
3. Add to Vercel environment variables:
   ```
   ARWEAVE_WALLET_KEY={"kty":"RSA",...}
   ARWEAVE_ENVIRONMENT=production
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
   ```

**Files**: Integration already exists, just needs wallet
**Dependencies**: None
**Recommendation**: ⭐ **DO IMMEDIATELY** (or set to testing mode)

---

## ⚠️ HIGH PRIORITY - Security & Compliance

### 4. Add Contact Email Verification
**Impact**: Security - prevents sending shares to wrong emails
**Effort**: 4 hours
**Complexity**: Medium

**What to Build**:
- Send verification email when contact added
- Verification token system
- Only allow share assignment to verified contacts
- UI to show verification status

**Files to Create/Modify**:
- `/src/components/contacts/ContactManagement.tsx` - Add verification UI
- `/supabase/functions/verify-contact/index.ts` - New edge function
- `/supabase/migrations/011_add_contact_verification.sql` - New migration

**Recommendation**: ⭐⭐ **DO WITHIN 1 WEEK**

---

### 5. Implement Rate Limiting
**Impact**: Security - prevents brute force attacks
**Effort**: 6 hours
**Complexity**: Medium

**What to Build**:
- Rate limit login attempts (5 per 15 min per IP)
- Rate limit password reset (3 per hour per email)
- Rate limit API calls (100 per minute per user)
- Use Supabase Row Level Security + Redis/Upstash

**Files to Create**:
- `/src/middleware/rateLimiter.ts`
- Implement in auth components

**Recommendation**: ⭐⭐ **DO WITHIN 2 WEEKS**

---

## 📊 MEDIUM PRIORITY - Features

### 6. Create Audit Log Viewer UI
**Impact**: Compliance feature (marketed in Premium plan)
**Effort**: 8 hours
**Complexity**: Medium

**What to Build**:
- Admin page `/admin/audit-logs`
- Filter by user, date, action type
- Export to CSV
- Pagination

**Files to Create**:
- `/src/components/admin/AuditLogs.tsx`
- `/src/components/admin/AuditLogFilters.tsx`

**Database**: Already has logs table
**Recommendation**: ⭐ **DO WITHIN 1 MONTH**

---

### 7. Complete Emergency Release Feature
**Impact**: Makes emergency release actually work
**Effort**: 6 hours
**Complexity**: Medium

**What's Missing**:
- Email delivery to contacts with shares
- 24-hour cooldown enforcement
- Tracking of emergency releases

**Files to Modify**:
- `/src/components/secret/EmergencyReleaseModal.tsx`
- `/supabase/functions/emergency-release/index.ts` (new)

**Recommendation**: ⭐ **DO WITHIN 1 MONTH**

---

### 8. Add Error Tracking (Sentry)
**Impact**: Better debugging and monitoring
**Effort**: 2 hours
**Complexity**: Low

**Steps**:
1. Sign up at sentry.io
2. Install SDK: `pnpm add @sentry/react @sentry/vite-plugin`
3. Configure in `/src/main.tsx`
4. Add error boundaries

**Recommendation**: ⭐ **DO WITHIN 2 WEEKS**

---

## 🎯 LOW PRIORITY - Nice to Have

### 9. Implement S3 Enterprise Storage (OPTIONAL)
**Impact**: Adds third storage option
**Effort**: 12 hours
**Complexity**: High

**Pros**:
- Complete the marketed "Enterprise Cloud" feature
- Familiar storage for enterprises

**Cons**:
- Arweave already provides premium storage
- Adds AWS dependency and costs
- More infrastructure to maintain

**Recommendation**: ❌ **SKIP FOR NOW** - Arweave covers this use case

---

### 10. Implement Custom Check-in Times (OPTIONAL)
**Impact**: Premium feature
**Effort**: 8 hours
**Complexity**: Medium

**What's Needed**:
- UI for setting custom times
- Cron job scheduling logic
- Database schema update

**Alternative**: Remove from pricing page

**Recommendation**: ⚠️ **REMOVE FROM PRICING** (complexity vs value)

---

### 11. Implement Video Support (OPTIONAL)
**Impact**: Marketed feature
**Effort**: 20+ hours
**Complexity**: Very High

**What's Needed**:
- Large file upload (streaming)
- Video encryption
- Storage quota enforcement (5GB)
- Video player with decryption
- Transcoding?

**Alternative**: Remove from pricing page

**Recommendation**: ❌ **REMOVE FROM PRICING** (too complex for MVP)

---

### 12. Instant Contact Notification with Cooldown (OPTIONAL)
**Impact**: Mentioned in pricing
**Effort**: 6 hours
**Complexity**: Medium

**What's Needed**:
- Separate from emergency release
- 24-hour cooldown tracking
- UI button

**Alternative**: Clarify emergency release IS this feature

**Recommendation**: ⚠️ **CLARIFY MARKETING** (emergency release = this)

---

## 📝 MARKETING PAGE UPDATES NEEDED

### Update Pricing.tsx to Match Reality

**Remove These (Not Implemented)**:
- Line 68: "Encrypted video wills and messages"
- Line 176-180: "Custom Check-in Times" (Premium)
- Line 155-159: "Instant contact notification" (clarify it's Emergency Release)

**Update These (Now Implemented)**:
- Line 129-133: "Permanent Arweave Storage" ✅ **KEEP - WORKS!**
- Line 136-141: "Enterprise Cloud Storage" ⚠️ **REMOVE** (or clarify Arweave IS enterprise)

---

## 🎯 RECOMMENDED IMPLEMENTATION ORDER

### Week 1 (Critical - 2-3 hours total)
1. ✅ Configure cron jobs (30 min)
2. ✅ Configure Resend API (15 min)
3. ✅ Configure Arweave wallet (1 hour) OR set to testing mode
4. ✅ Update pricing page (30 min)

### Week 2-3 (Security - 10 hours)
5. ✅ Add contact email verification (4 hours)
6. ✅ Implement rate limiting (6 hours)

### Week 4 (Features - 16 hours)
7. ✅ Add Sentry error tracking (2 hours)
8. ✅ Create audit log viewer UI (8 hours)
9. ✅ Complete emergency release (6 hours)

### Future (Optional)
- S3 storage - SKIP
- Custom check-in times - SKIP or remove from pricing
- Video support - SKIP or remove from pricing
- Instant notifications - CLARIFY in marketing

---

## 📊 CURRENT FEATURE COMPLETENESS

| Category | Status | Notes |
|----------|--------|-------|
| Core Crypto | ✅ 100% | Audited, solid |
| Storage Options | ✅ 66% | Self-hosted + Arweave (S3 optional) |
| Check-in System | ⚠️ 70% | Works, needs cron config |
| Email System | ⚠️ 80% | Works, needs Resend config |
| Payments | ✅ 100% | PayPal + Stripe both work |
| 2FA | ✅ 100% | TOTP + WebAuthn |
| Contact System | ⚠️ 60% | Works, needs verification |
| Emergency Release | ⚠️ 60% | UI exists, needs email delivery |
| Admin Dashboard | ⚠️ 75% | Basic, needs audit log viewer |
| Security | ⚠️ 50% | No rate limiting |

**Overall Completeness: ~75%**

---

## 🎉 WHAT YOU ALREADY HAVE

Don't underestimate what's DONE:
- ✅ Bank-grade encryption (audited)
- ✅ Shamir's Secret Sharing
- ✅ Zero-knowledge architecture
- ✅ QR code generation/scanning
- ✅ 2FA (TOTP + WebAuthn)
- ✅ Stripe + PayPal payments
- ✅ Arweave permanent storage
- ✅ Email infrastructure
- ✅ Database schema complete
- ✅ Edge functions ready
- ✅ Admin dashboard
- ✅ Contact management
- ✅ Dark mode polish

**You're closer than you think!** 🚀

---

## 💡 RECOMMENDED MVP STRATEGY

### Option A: Launch Now (Recommended)
1. Configure cron jobs + emails (1 hour)
2. Set Arweave to testing mode (10 min)
3. Update pricing page (30 min)
4. Add error tracking (2 hours)
**Total: 4 hours to production-ready**

### Option B: Secure Launch (Safer)
1. Everything in Option A
2. Add contact verification (4 hours)
3. Add rate limiting (6 hours)
**Total: 14 hours to secure production**

### Option C: Feature Complete (Best)
1. Everything in Option B
2. Audit log viewer (8 hours)
3. Complete emergency release (6 hours)
**Total: 28 hours to fully featured**

---

## 📌 NEXT STEPS

1. **Decide**: Which option above fits your timeline?
2. **Configure**: Set up cron jobs, Resend, and Arweave (Option A)
3. **Test**: Verify check-ins and emails work
4. **Deploy**: Push to production
5. **Monitor**: Watch for issues with Sentry
6. **Iterate**: Add security features as needed

**You have a SOLID foundation. Time to ship! 🚀**
