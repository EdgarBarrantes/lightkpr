# LightKPR Deployment Guide

This guide covers deploying LightKPR to Vercel with Arweave integration enabled.

## Prerequisites

- ✅ Vercel account with project set up
- ✅ Supabase project configured
- ✅ Arweave wallet with AR tokens (already configured in your Vercel)
- ✅ PayPal client ID for payments

## Environment Variables Setup

### 1. Vercel Environment Variables

Go to **Vercel Dashboard → Your Project → Settings → Environment Variables**

#### Required Variables

Add these environment variables (if not already present):

| Variable Name | Description | Where to Get It | Environment |
|--------------|-------------|-----------------|-------------|
| `VITE_SUPABASE_URL` | Supabase project URL | Supabase Dashboard → Settings → API → Project URL | All |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous key | Supabase Dashboard → Settings → API → anon public | All |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | Supabase Dashboard → Settings → API → service_role (secret!) | All |
| `ARWEAVE_WALLET_KEY` | Production Arweave wallet JSON | Your Arweave wallet file | Production |
| `VITE_PAYPAL_CLIENT_ID` | PayPal client ID | PayPal Developer Dashboard | All |

#### ⚠️ Critical: Add SUPABASE_SERVICE_ROLE_KEY

**This is REQUIRED for Arweave uploads to work!**

1. Go to Supabase Dashboard
2. Navigate to: **Settings → API**
3. Find the **service_role** key (NOT the anon key)
4. Copy the entire key
5. In Vercel: Add new environment variable
   - Name: `SUPABASE_SERVICE_ROLE_KEY`
   - Value: `[paste the service_role key]`
   - Environment: Check all (Production, Preview, Development)

#### Optional Variables (for Testing)

| Variable Name | Description | Default Behavior |
|--------------|-------------|------------------|
| `ARWEAVE_ENVIRONMENT` | Set to `testing` to use test wallet | Defaults to `production` |
| `ARWEAVE_WALLET_KEY_TESTING` | Testing Arweave wallet JSON | Falls back to mock mode if not set |

### 2. Environment Variable Examples

**Production Setup (Current):**
```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... # Different from anon key!
ARWEAVE_WALLET_KEY={"kty":"RSA","n":"...","e":"AQAB",...}
VITE_PAYPAL_CLIENT_ID=your-paypal-client-id
```

**Testing/Staging Setup (Optional):**
```bash
# All the above, plus:
ARWEAVE_ENVIRONMENT=testing
ARWEAVE_WALLET_KEY_TESTING={"kty":"RSA","n":"...","e":"AQAB",...}
```

## Deployment Checklist

### Pre-Deployment

- [ ] All environment variables set in Vercel
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is the **service_role** key (not anon)
- [ ] `ARWEAVE_WALLET_KEY` has sufficient AR tokens
- [ ] Database schema deployed to Supabase (see README.md)

### Deployment Steps

1. **Push to Git:**
   ```bash
   git push origin your-branch
   ```

2. **Vercel Auto-Deploys:**
   - Vercel automatically builds and deploys
   - Check build logs for errors
   - API routes are deployed to `/api/*`

3. **Verify Deployment:**
   - Visit your Vercel deployment URL
   - Check browser console for errors
   - Test user signup/login flow

### Post-Deployment Testing

#### Test 1: Authentication
1. Sign up for a new account
2. Verify email confirmation works
3. Log in successfully

#### Test 2: Free Plan (Self Storage)
1. Create a beacon with "Self Storage" option
2. Provide a test URL
3. Verify beacon creation succeeds
4. Test recovery with shares

#### Test 3: Paid Plan (Arweave)
1. Upgrade to Lite or Unlimited plan (test with PayPal sandbox)
2. Create a beacon with "Arweave" storage option
3. Upload a small test file (< 1MB)
4. Check browser console for upload logs
5. Verify you see either:
   - "Successfully uploaded to Arweave: [txId]" (production)
   - "[MOCK UPLOAD] File not actually uploaded" (if testing/mock mode)
6. Test recovery and download

## Troubleshooting

### Issue: "User not authenticated" error

**Cause:** Supabase session not available

**Fix:**
1. Check if user is logged in
2. Clear browser cache and cookies
3. Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are correct

### Issue: "Arweave storage requires a paid plan"

**Cause:** User doesn't have premium subscription

**Fix:**
1. User needs to upgrade to Lite or Unlimited plan
2. Verify PayPal integration is working
3. Check user metadata: `isPremium: true` and `plan: 'lite'` or `'unlimited'`

### Issue: "Invalid authentication token"

**Cause:** `SUPABASE_SERVICE_ROLE_KEY` not set or incorrect

**Fix:**
1. Go to Vercel → Settings → Environment Variables
2. Verify `SUPABASE_SERVICE_ROLE_KEY` exists
3. Compare with Supabase Dashboard → API → service_role key
4. Must be the **service_role** key, NOT anon key
5. Redeploy after updating

### Issue: "ARWEAVE_WALLET_KEY not configured"

**Cause:** Wallet key missing or invalid JSON

**Fix:**
1. Verify `ARWEAVE_WALLET_KEY` exists in Vercel
2. Check JSON is valid (should start with `{"kty":"RSA",...}`)
3. Ensure entire wallet JSON is copied (can be very long)
4. Redeploy after updating

### Issue: "File size exceeds limit"

**Cause:** File too large for user's plan

**Fix:**
- Lite plan: Max 10MB per file
- Unlimited plan: Max 5GB per file
- User needs to upgrade or reduce file size

### Issue: Mock uploads in production

**Symptom:** Console shows "[MOCK UPLOAD]" messages

**Cause:**
- `ARWEAVE_WALLET_KEY` not properly configured, OR
- `ARWEAVE_ENVIRONMENT=testing` is set with no test wallet

**Fix:**
1. Check `ARWEAVE_WALLET_KEY` is set in Production environment
2. Remove `ARWEAVE_ENVIRONMENT=testing` from Production
3. Redeploy

## Monitoring

### Check Arweave Uploads

**In Browser Console (Development):**
- Success: "Successfully uploaded to Arweave: [transaction-id]"
- Mock: "[MOCK UPLOAD] File not actually uploaded"

**Verify on Arweave:**
1. Copy transaction ID from response
2. Visit: `https://arweave.net/[transaction-id]`
3. Should see the uploaded file (encrypted)

**Check Wallet Balance:**
1. Get wallet address from your Arweave wallet JSON
2. Visit: `https://viewblock.io/arweave/address/[your-address]`
3. Monitor AR token balance (decreases with uploads)

### Vercel Function Logs

**View API Logs:**
1. Vercel Dashboard → Deployments → Select deployment
2. Click "Functions" tab
3. Select `/api/upload-to-arweave`
4. View real-time logs

**Look for:**
- "Uploading file to Arweave: [filename]"
- "Successfully uploaded to Arweave: [txId]"
- Error messages (if any)

## Cost Monitoring

**Arweave Storage Costs:**
- ~$0.20 per GB (permanent, one-time)
- Monitor wallet balance regularly
- Set up alerts if balance drops below threshold

**Recommended:**
- Keep at least 1 AR token (~$40-50) in wallet
- Refill when balance drops below 0.5 AR

## Security Best Practices

### Environment Variables

✅ **DO:**
- Store all secrets in Vercel Environment Variables
- Use different wallets for production vs testing
- Rotate `SUPABASE_SERVICE_ROLE_KEY` periodically
- Keep wallet backup in secure location (password manager)

❌ **DON'T:**
- Commit secrets to Git
- Share service role key publicly
- Use production wallet in development
- Expose wallet keys in client-side code

### Wallet Security

✅ **DO:**
- Keep wallet JSON file encrypted locally
- Use hardware wallet for large amounts
- Monitor wallet transactions regularly
- Set up transaction alerts

❌ **DON'T:**
- Store unencrypted wallet on disk
- Share wallet with team members
- Use same wallet across projects
- Keep all AR tokens in one wallet

## Scaling Considerations

**When you need to scale:**

### High Upload Volume
- Consider using Irys (Bundlr) for batched uploads
- Implement upload queue system
- Add rate limiting

### Cost Optimization
- Implement file compression before upload
- Set stricter file size limits
- Charge users per GB uploaded

### Performance
- Add CDN caching for downloads
- Implement lazy loading for file lists
- Use Arweave gateways for faster downloads

## Support

**If you encounter issues:**

1. Check Vercel deployment logs
2. Review Supabase auth logs
3. Monitor Arweave transaction status
4. Check browser console for errors

**Common Resources:**
- [Arweave Network Status](https://viewblock.io/arweave)
- [Supabase Status](https://status.supabase.com/)
- [Vercel Status](https://www.vercel-status.com/)

## Rollback Plan

**If deployment fails:**

1. **Immediate Rollback:**
   ```bash
   # In Vercel Dashboard
   Deployments → Select previous working deployment → Promote to Production
   ```

2. **Fix Issues:**
   - Review error logs
   - Fix code/configuration
   - Test locally

3. **Redeploy:**
   ```bash
   git push origin main
   ```

## Next Steps After Deployment

1. **Test all user flows** (signup, create beacon, recover, Arweave upload)
2. **Monitor costs** for first week
3. **Set up alerts** for wallet balance
4. **Document any custom configurations**
5. **Train support team** on troubleshooting

---

**Deployment Status Checklist:**

- [ ] All environment variables configured
- [ ] SUPABASE_SERVICE_ROLE_KEY added
- [ ] Deployment successful in Vercel
- [ ] Authentication flow tested
- [ ] Self-storage tested
- [ ] Arweave upload tested
- [ ] File recovery tested
- [ ] Wallet balance monitored
- [ ] Logs reviewed for errors
- [ ] Production ready ✅
