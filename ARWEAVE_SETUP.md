# Arweave Setup Checklist

Quick reference for enabling Arweave integration in LightKPR.

## ✅ Pre-Deployment Checklist

### Required Environment Variables

| Variable | Status | Location | Notes |
|----------|--------|----------|-------|
| `VITE_SUPABASE_URL` | [ ] | Vercel | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | [ ] | Vercel | Supabase anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | [ ] | Vercel | ⚠️ **CRITICAL** - Service role key (NOT anon) |
| `ARWEAVE_WALLET_KEY` | [ ] | Vercel | Production wallet JSON |
| `VITE_PAYPAL_CLIENT_ID` | [ ] | Vercel | PayPal client ID |

### Optional (Testing)

| Variable | Status | Location | Notes |
|----------|--------|----------|-------|
| `ARWEAVE_ENVIRONMENT` | [ ] | Vercel | Set to `testing` for test mode |
| `ARWEAVE_WALLET_KEY_TESTING` | [ ] | Vercel | Test wallet (optional) |

---

## 🚀 Deployment Steps

### Step 1: Add SUPABASE_SERVICE_ROLE_KEY

**This is the ONLY missing piece!**

1. [ ] Go to Supabase Dashboard
2. [ ] Navigate to: Settings → API
3. [ ] Find **service_role** section (NOT anon)
4. [ ] Copy the `service_role` secret key
5. [ ] Go to Vercel Dashboard → Your Project → Settings → Environment Variables
6. [ ] Click "Add New"
   - Name: `SUPABASE_SERVICE_ROLE_KEY`
   - Value: `[paste service_role key]`
   - Environment: ✅ Production ✅ Preview ✅ Development
7. [ ] Click "Save"

### Step 2: Verify Existing Variables

8. [ ] In Vercel Environment Variables, confirm these exist:
   - `ARWEAVE_WALLET_KEY` (you mentioned this is already set ✅)
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_PAYPAL_CLIENT_ID`

### Step 3: Deploy

9. [ ] Push code to trigger deployment:
   ```bash
   git push origin main
   ```

10. [ ] Wait for Vercel to build and deploy
11. [ ] Check deployment logs for any errors

---

## ✅ Post-Deployment Testing

### Quick Smoke Test

1. [ ] Visit your deployed site
2. [ ] Sign up/log in to account
3. [ ] Check browser console for errors
4. [ ] Verify pages load correctly

### Arweave Upload Test

**With Free Account:**
1. [ ] Try to select Arweave storage
2. [ ] Should see: "This storage option requires a paid plan"
3. [ ] "Upgrade Now" button shown
4. [ ] ✅ Working as expected

**With Paid Account (Lite/Unlimited):**
1. [ ] Select Arweave storage
2. [ ] Upload small test file (< 1MB)
3. [ ] Create beacon
4. [ ] Check browser console for:
   - Production: `"Successfully uploaded to Arweave: [txId]"`
   - OR Mock: `"[MOCK UPLOAD] File not actually uploaded"`
5. [ ] Beacon created successfully
6. [ ] ✅ Upload working

### Recovery Test

1. [ ] Go to "Recover Secret" page
2. [ ] Enter required shares from previous beacon
3. [ ] Click "Restore Beacon"
4. [ ] File URLs shown with "Arweave" badge
5. [ ] Click "Download" button
6. [ ] File downloads successfully
7. [ ] ✅ Recovery working

---

## 🔍 Verification Commands

### Check Environment Variables (Vercel CLI)

```bash
vercel env ls
```

Should show:
- `SUPABASE_SERVICE_ROLE_KEY` ✅
- `ARWEAVE_WALLET_KEY` ✅
- Other required variables ✅

### Test API Endpoint (Browser Console)

```javascript
// Test authentication
fetch('/api/upload-to-arweave', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer test-invalid-token'
  },
  body: JSON.stringify({ fileData: 'test', fileName: 'test.txt' })
}).then(r => r.json()).then(console.log);

// Expected: { error: "Invalid authentication token" }
// This confirms API is running and validating auth ✅
```

---

## 🐛 Common Issues

### Issue: "Invalid authentication token"

**Problem:** `SUPABASE_SERVICE_ROLE_KEY` missing or wrong

**Fix:**
1. [ ] Verify variable exists in Vercel
2. [ ] Copy from Supabase Dashboard → API → **service_role** (NOT anon)
3. [ ] Redeploy

### Issue: "Arweave storage requires a paid plan"

**Problem:** User doesn't have premium subscription

**Fix:**
1. [ ] User needs Lite or Unlimited plan
2. [ ] Verify PayPal integration working
3. [ ] Check user metadata: `isPremium: true`, `plan: 'lite'` or `'unlimited'`

### Issue: "[MOCK UPLOAD]" in production

**Problem:** Wallet not configured properly

**Fix:**
1. [ ] Check `ARWEAVE_WALLET_KEY` exists in Production
2. [ ] Verify JSON format is valid
3. [ ] Remove `ARWEAVE_ENVIRONMENT=testing` from Production
4. [ ] Redeploy

---

## 📊 Monitoring

### After Deployment, Monitor:

1. [ ] **Vercel Function Logs**
   - Go to: Deployments → Functions → `/api/upload-to-arweave`
   - Look for successful uploads
   - Watch for errors

2. [ ] **Arweave Wallet Balance**
   - Visit: `https://viewblock.io/arweave/address/[your-address]`
   - Monitor AR token balance
   - Set alert when < 0.5 AR remaining

3. [ ] **User Reports**
   - Users can upload files ✅
   - Downloads working ✅
   - No errors reported ✅

---

## 💰 Cost Tracking

### First Week:
- [ ] Day 1: Check wallet balance: _____ AR
- [ ] Day 3: Check wallet balance: _____ AR
- [ ] Day 7: Check wallet balance: _____ AR
- [ ] Calculate usage: _____ AR spent
- [ ] Estimate monthly cost: _____ AR/month

### Typical Costs:
- ~$0.20 per GB permanently stored
- 1 AR ≈ $40-50 USD (varies)
- Recommend keeping 1+ AR in wallet

---

## 📝 Notes

**Deployment Date:** _______________

**Deployed By:** _______________

**Environment:**
- [ ] Production
- [ ] Staging/Preview
- [ ] Development

**Wallet Address:** _______________

**Initial Balance:** _____ AR

**Issues Encountered:**
-

**Resolution:**
-

---

## ✨ You're Done!

When all checkboxes are complete:

✅ Arweave integration is LIVE
✅ Users can upload files permanently
✅ You pay for storage via your wallet
✅ Users pay you via subscriptions

**Full documentation:** [DEPLOYMENT.md](DEPLOYMENT.md) | [TESTING.md](TESTING.md)

**Support:** Check Vercel logs, Supabase logs, and browser console for issues.
