# Testing Guide - Arweave Integration

This guide provides test cases for validating the Arweave integration in LightKPR.

## Test Environments

### 1. Local Development (Mock Mode)
- No Arweave wallet configured
- Generates fake transaction IDs
- No actual uploads
- Perfect for UI/UX testing

### 2. Staging/Preview (Testing Mode)
- Set `ARWEAVE_ENVIRONMENT=testing`
- Uses `ARWEAVE_WALLET_KEY_TESTING`
- Uploads to Arweave testnet
- Uses test AR tokens

### 3. Production
- Uses `ARWEAVE_WALLET_KEY`
- Real uploads to Arweave mainnet
- Costs real AR tokens
- Only test with small files!

## Pre-Test Setup

### Required Test Accounts

Create these test users in your Supabase:

1. **Free User:**
   - Email: `test-free@example.com`
   - Metadata: `{ isPremium: false }`

2. **Lite Plan User:**
   - Email: `test-lite@example.com`
   - Metadata: `{ isPremium: true, plan: 'lite' }`

3. **Unlimited User:**
   - Email: `test-unlimited@example.com`
   - Metadata: `{ isPremium: true, plan: 'unlimited' }`

### Test Files

Prepare these test files:

1. **Small text file:** `test-small.txt` (100 bytes)
2. **Medium image:** `test-medium.jpg` (5 MB)
3. **Large file:** `test-large.pdf` (11 MB)
4. **Encrypted file:** Already encrypted file to verify double encryption

## Test Cases

### TC1: Free User - Arweave Access Denied

**Objective:** Verify free users cannot use Arweave storage

**Prerequisites:** Logged in as free user

**Steps:**
1. Navigate to "Create Beacon" page
2. Check the "Include Files" checkbox
3. Click on "Arweave" storage option

**Expected Result:**
- Error message displayed: "This storage option requires a paid plan"
- "Upgrade Now" and "View Plans" buttons shown
- Arweave not selected

**Status:** [ ]

---

### TC2: Lite User - Small File Upload

**Objective:** Verify Lite users can upload files ≤ 10MB

**Prerequisites:** Logged in as Lite plan user

**Steps:**
1. Navigate to "Create Beacon" page
2. Enter secret: "Test secret for Arweave"
3. Check "Include Files"
4. Select "Arweave" storage
5. Upload `test-medium.jpg` (5 MB)
6. Fill in other fields (description, shares, threshold)
7. Click "Light a Beacon"

**Expected Result:**
- Upload succeeds
- Console shows: "Successfully uploaded to Arweave: [txId]" or "[MOCK UPLOAD]"
- Transaction ID stored in format: `arweave://[txId]`
- Beacon created successfully

**Status:** [ ]

---

### TC3: Lite User - File Too Large

**Objective:** Verify file size limit enforcement for Lite plan

**Prerequisites:** Logged in as Lite plan user

**Steps:**
1. Navigate to "Create Beacon" page
2. Check "Include Files"
3. Select "Arweave" storage
4. Upload `test-large.pdf` (11 MB)
5. Fill in other fields
6. Click "Light a Beacon"

**Expected Result:**
- Error message: "File size exceeds 10MB limit for lite plan"
- Beacon not created
- No Arweave upload attempted

**Status:** [ ]

---

### TC4: Unlimited User - Large File Upload

**Objective:** Verify Unlimited users can upload files up to 5GB

**Prerequisites:** Logged in as Unlimited plan user

**Steps:**
1. Navigate to "Create Beacon" page
2. Check "Include Files"
3. Select "Arweave" storage
4. Upload `test-large.pdf` (11 MB)
5. Fill in other fields
6. Click "Light a Beacon"

**Expected Result:**
- Upload succeeds
- Console shows upload log
- Transaction ID stored
- Beacon created successfully

**Status:** [ ]

---

### TC5: File Recovery from Arweave

**Objective:** Verify files can be downloaded from Arweave

**Prerequisites:**
- Beacon created with Arweave file (from TC2)
- Have required threshold of shares

**Steps:**
1. Navigate to "Recover Secret" page
2. Enter/scan required shares
3. Click "Restore Beacon"
4. Locate file URL in "Associated Files" section
5. Verify "Arweave" badge is displayed
6. Click "Download" button

**Expected Result:**
- File downloads successfully
- File is decrypted correctly
- Original file content matches uploaded file

**Status:** [ ]

---

### TC6: Multiple Storage Options

**Objective:** Verify user can select multiple storage options

**Prerequisites:** Logged in as Unlimited user

**Steps:**
1. Navigate to "Create Beacon" page
2. Check "Include Files"
3. Select both "Self Storage" and "Arweave"
4. Provide self-storage URL: `https://example.com/myfile.txt`
5. Upload a test file for Arweave
6. Complete beacon creation

**Expected Result:**
- Both storage options selected
- File uploaded to Arweave
- Self-storage URL also stored
- Beacon contains both URLs

**Status:** [ ]

---

### TC7: Authentication Required

**Objective:** Verify unauthenticated users cannot upload

**Prerequisites:** Not logged in

**Steps:**
1. Navigate to "Create Beacon" page (should redirect to login)
2. Or use browser dev tools to call API directly:
   ```javascript
   fetch('/api/upload-to-arweave', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ fileData: 'test', fileName: 'test.txt' })
   })
   ```

**Expected Result:**
- Redirected to login page, OR
- API returns 401 Unauthorized
- No upload occurs

**Status:** [ ]

---

### TC8: Invalid JWT Token

**Objective:** Verify API rejects invalid tokens

**Prerequisites:** Valid file data

**Steps:**
1. Call API with invalid/expired token:
   ```javascript
   fetch('/api/upload-to-arweave', {
     method: 'POST',
     headers: {
       'Content-Type': 'application/json',
       'Authorization': 'Bearer invalid-token-12345'
     },
     body: JSON.stringify({
       fileData: btoa('test'),
       fileName: 'test.txt',
       fileType: 'text/plain'
     })
   })
   ```

**Expected Result:**
- API returns 401 or 403
- Error message: "Invalid authentication token"
- No upload occurs

**Status:** [ ]

---

### TC9: Mock Mode Verification

**Objective:** Verify mock mode works when no wallet configured

**Prerequisites:**
- `ARWEAVE_WALLET_KEY` not set (or set `ARWEAVE_ENVIRONMENT=testing` without test wallet)

**Steps:**
1. Deploy with mock configuration
2. Log in as Lite user
3. Upload file via Arweave
4. Check browser console
5. Check API response

**Expected Result:**
- Console shows: "[MOCK UPLOAD] File not actually uploaded to Arweave"
- Transaction ID starts with `TEST_`
- Response includes `"mock": true`
- Beacon created successfully
- No actual Arweave transaction

**Status:** [ ]

---

### TC10: Production Mode Verification

**Objective:** Verify real Arweave upload in production

**Prerequisites:**
- `ARWEAVE_WALLET_KEY` configured
- Wallet has AR tokens

**Steps:**
1. Log in as Lite user
2. Upload small test file (< 1 MB to minimize cost)
3. Check browser console
4. Note transaction ID
5. Visit `https://arweave.net/[transaction-id]`

**Expected Result:**
- Console shows: "Successfully uploaded to Arweave: [txId]"
- Response includes `"mock": false`
- Transaction ID is 43 characters (standard Arweave format)
- File accessible at Arweave URL
- File content is encrypted (not readable)

**Status:** [ ]

---

### TC11: File Encryption Verification

**Objective:** Verify files are encrypted before upload

**Prerequisites:** Production mode with real upload

**Steps:**
1. Create test file with known content: "SECRET DATA 12345"
2. Upload to Arweave via LightKPR
3. Get transaction ID
4. Visit `https://arweave.net/[transaction-id]`
5. Attempt to read file content

**Expected Result:**
- File content is binary/encrypted
- Cannot read "SECRET DATA 12345" in plain text
- File can only be decrypted with recovered key

**Status:** [ ]

---

### TC12: Concurrent Uploads

**Objective:** Verify multiple files can be uploaded simultaneously

**Prerequisites:** Logged in as Unlimited user

**Steps:**
1. Navigate to "Create Beacon"
2. Select Arweave storage
3. Upload 3 files at once (use file input multiple)
4. Complete beacon creation

**Expected Result:**
- All 3 files upload successfully
- Each gets unique transaction ID
- All stored in beacon metadata
- No race conditions or failures

**Status:** [ ]

---

### TC13: Network Failure Handling

**Objective:** Verify graceful error handling on network issues

**Prerequisites:**
- Chrome DevTools
- Logged in as Lite user

**Steps:**
1. Open Chrome DevTools → Network tab
2. Set throttling to "Offline"
3. Attempt file upload
4. Restore network
5. Retry upload

**Expected Result:**
- Clear error message shown to user
- No crash or infinite loading
- Retry succeeds after network restored

**Status:** [ ]

---

### TC14: Transaction Status Check

**Objective:** Verify transaction status checking works

**Prerequisites:** Real Arweave upload completed

**Steps:**
1. Get transaction ID from previous upload
2. Use browser console:
   ```javascript
   const arweaveService = new ArweaveService();
   const status = await arweaveService.getTransactionStatus('[txId]');
   console.log(status);
   ```

**Expected Result:**
- Returns object: `{ confirmed: boolean, blockHeight?: number }`
- New transactions: `confirmed: false`
- Older transactions: `confirmed: true` with block height

**Status:** [ ]

---

### TC15: Cost Estimation

**Objective:** Verify cost estimation works

**Prerequisites:** None (works client-side)

**Steps:**
1. Use browser console:
   ```javascript
   const arweaveService = new ArweaveService();
   const cost = await arweaveService.estimateCost(1024 * 1024); // 1MB
   console.log('Cost for 1MB:', cost, 'AR');
   ```

**Expected Result:**
- Returns AR cost as string
- Typical cost: ~0.000002 AR per MB
- No errors

**Status:** [ ]

---

## Performance Tests

### PT1: Upload Speed

**Test:** Upload 10MB file, measure time

**Acceptance Criteria:**
- < 30 seconds on good connection
- Progress indication shown (if implemented)

**Status:** [ ]

### PT2: Download Speed

**Test:** Download 10MB file from Arweave

**Acceptance Criteria:**
- < 20 seconds on good connection
- Download starts immediately

**Status:** [ ]

### PT3: API Response Time

**Test:** Call `/api/upload-to-arweave` with 1MB file

**Acceptance Criteria:**
- < 5 seconds response time
- < 2 seconds for validation
- Bulk of time is Arweave upload

**Status:** [ ]

---

## Security Tests

### ST1: SQL Injection

**Test:** Attempt SQL injection in file metadata

**Steps:**
```javascript
await arweaveService.uploadFile(file, {
  'Test': "'; DROP TABLE users; --"
});
```

**Expected:** No SQL injection, metadata sanitized

**Status:** [ ]

### ST2: XSS in Filenames

**Test:** Upload file with malicious filename

**Steps:**
```javascript
const file = new File(['test'], '<script>alert(1)</script>.txt');
await arweaveService.uploadFile(file);
```

**Expected:** Filename sanitized, no XSS

**Status:** [ ]

### ST3: CORS Validation

**Test:** Call API from unauthorized origin

**Expected:** CORS policy blocks unauthorized origins

**Status:** [ ]

---

## Test Results Summary

**Date:** _______________
**Tester:** _______________
**Environment:** [ ] Local [ ] Staging [ ] Production

**Pass Rate:** ____ / ____ tests passed

**Critical Issues:**
-

**Minor Issues:**
-

**Notes:**
-

---

## Automated Testing

**TODO: Implement E2E tests using Playwright:**

```typescript
// tests/arweave-upload.spec.ts
test('Lite user can upload file to Arweave', async ({ page }) => {
  await page.goto('/signin');
  await page.fill('[name="email"]', 'test-lite@example.com');
  await page.fill('[name="password"]', 'test-password');
  await page.click('button[type="submit"]');

  await page.goto('/create');
  await page.fill('[name="secret"]', 'Test secret');
  await page.check('[name="hasFiles"]');
  await page.click('text=Arweave');

  const fileInput = await page.locator('input[type="file"]');
  await fileInput.setInputFiles('test-files/small.txt');

  await page.fill('[name="description"]', 'Test beacon');
  await page.click('button:has-text("Light a Beacon")');

  await expect(page.locator('text=Process Complete')).toBeVisible();
});
```

---

## Test Data Cleanup

After testing, clean up:

1. **Delete Test Beacons:**
   ```sql
   DELETE FROM secrets WHERE user_id IN (
     SELECT id FROM auth.users WHERE email LIKE 'test-%@example.com'
   );
   ```

2. **Remove Test Users** (optional):
   - Go to Supabase Dashboard → Authentication → Users
   - Delete test accounts manually

3. **Note Arweave Costs:**
   - Production uploads are permanent
   - Track wallet balance
   - Calculate testing costs

---

**Happy Testing! 🧪**
