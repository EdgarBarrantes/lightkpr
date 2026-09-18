# OAuth Social Login Setup Guide

**Last Updated:** 2025-11-17
**Feature:** Social Login with Google, Apple, Microsoft, and GitHub

---

## Overview

LightKPR now supports OAuth social login with four providers:
- **Google** - Broadest reach, trusted by most users
- **Apple** - Privacy-focused, preferred by iOS users
- **Microsoft** - Enterprise and business users
- **GitHub** - Developers and tech-savvy users

This guide will walk you through configuring each provider in Supabase.

---

## Why These Providers?

For a **security-focused application** like LightKPR (Dead Man's Switch), we chose providers that align with our target audience:

1. **Google** - Essential (90%+ of users have Gmail)
2. **Apple** - Strong privacy branding, trusted by security-conscious users
3. **Microsoft** - Business professionals, enterprise users
4. **GitHub** - Developers who understand the technical aspects

We **intentionally excluded**:
- Facebook/Meta (privacy concerns)
- Twitter/X (platform instability)

---

## General Setup Process

For each provider, you'll need to:
1. Create an OAuth application in the provider's developer console
2. Configure redirect URLs
3. Get Client ID and Client Secret
4. Add credentials to Supabase
5. Enable the provider in Supabase Auth
6. Test the integration

---

## 1. Google OAuth Setup

### Step 1: Create Google OAuth Application

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Navigate to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth client ID**
5. Configure the OAuth consent screen:
   - User Type: **External**
   - App name: **LightKPR**
   - User support email: Your email
   - Developer contact: Your email
   - Add scopes: `email`, `profile`, `openid`
   - Add test users if needed (for development)
6. Create OAuth 2.0 Client ID:
   - Application type: **Web application**
   - Name: **LightKPR Production**
   - Authorized redirect URIs:
     ```
     https://<your-project-ref>.supabase.co/auth/v1/callback
     ```

### Step 2: Configure in Supabase

1. Go to Supabase Dashboard → **Authentication** → **Providers**
2. Find **Google** in the provider list
3. Enable Google provider
4. Add credentials:
   - **Client ID**: From Google Cloud Console
   - **Client Secret**: From Google Cloud Console
5. Click **Save**

### Step 3: Testing

```typescript
// This is already implemented in SocialLogin component
await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: `${window.location.origin}/beacons`,
  },
});
```

### Google-Specific Notes

- **Verification**: Google may require app verification for production use
- **Scopes**: We only request `email` and `profile` - minimal permissions
- **Refresh tokens**: Enabled via `access_type: 'offline'` in code

---

## 2. Apple OAuth Setup

### Step 1: Create Apple Service ID

1. Go to [Apple Developer](https://developer.apple.com/)
2. Navigate to **Certificates, Identifiers & Profiles**
3. Click **Identifiers** → **+** (Add button)
4. Select **Services IDs** → **Continue**
5. Configuration:
   - Description: **LightKPR**
   - Identifier: `com.lightkpr.auth` (must be unique)
   - Enable **Sign in with Apple**
6. Configure Sign in with Apple:
   - Primary App ID: Create or select an App ID
   - Domains and Subdomains:
     ```
     <your-project-ref>.supabase.co
     ```
   - Return URLs:
     ```
     https://<your-project-ref>.supabase.co/auth/v1/callback
     ```

### Step 2: Create Private Key

1. Go to **Keys** → **+** (Add button)
2. Key Name: **LightKPR Sign in with Apple**
3. Enable **Sign in with Apple**
4. Configure: Select your Service ID
5. **Download** the private key (.p8 file)
   - ⚠️ You can only download once - save it securely!
6. Note the **Key ID** (10 characters)

### Step 3: Get Team ID

1. Go to [Apple Developer Membership](https://developer.apple.com/account)
2. Find your **Team ID** (10 characters)

### Step 4: Configure in Supabase

1. Go to Supabase Dashboard → **Authentication** → **Providers**
2. Find **Apple** in the provider list
3. Enable Apple provider
4. Add credentials:
   - **Services ID**: `com.lightkpr.auth` (from Step 1)
   - **Secret Key**: Paste contents of .p8 file
   - **Secret Key ID**: The Key ID from Step 2
   - **Team ID**: Your Apple Team ID
5. Click **Save**

### Apple-Specific Notes

- **Privacy**: Apple requires privacy policy URL before going live
- **Email relay**: Users can hide their real email (Apple provides relay address)
- **Name**: First sign-in provides name, subsequent logins do not
- **Testing**: Use Apple Developer account for testing

---

## 3. Microsoft/Azure AD OAuth Setup

### Step 1: Register Application in Azure

1. Go to [Azure Portal](https://portal.azure.com/)
2. Navigate to **Azure Active Directory** → **App registrations**
3. Click **New registration**
4. Configuration:
   - Name: **LightKPR**
   - Supported account types: **Accounts in any organizational directory and personal Microsoft accounts**
   - Redirect URI:
     - Platform: **Web**
     - URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
5. Click **Register**

### Step 2: Create Client Secret

1. In your app registration, go to **Certificates & secrets**
2. Click **New client secret**
3. Description: **LightKPR Production**
4. Expires: **24 months** (or your preference)
5. Click **Add**
6. **Copy the secret value immediately** (you won't see it again)

### Step 3: Configure API Permissions

1. Go to **API permissions**
2. Click **Add a permission**
3. Select **Microsoft Graph**
4. Select **Delegated permissions**
5. Add these permissions:
   - `email`
   - `openid`
   - `profile`
   - `User.Read`
6. Click **Add permissions**
7. Click **Grant admin consent** (if you have admin rights)

### Step 4: Note Application ID

1. Go to **Overview**
2. Copy the **Application (client) ID**

### Step 5: Configure in Supabase

1. Go to Supabase Dashboard → **Authentication** → **Providers**
2. Find **Azure** in the provider list
3. Enable Azure provider
4. Add credentials:
   - **Client ID**: Application (client) ID from Azure
   - **Client Secret**: The secret value from Step 2
   - **Azure Tenant**: Use `common` for multi-tenant support
5. Click **Save**

### Microsoft-Specific Notes

- **Tenant**: Use `common` to allow both personal and work accounts
- **Work accounts**: Users can sign in with Office 365 accounts
- **MFA**: Respects organization's MFA policies automatically
- **Enterprise**: Popular with business users and professionals

---

## 4. GitHub OAuth Setup

### Step 1: Register OAuth App

1. Go to [GitHub Settings](https://github.com/settings/developers)
2. Click **OAuth Apps** → **New OAuth App**
3. Configuration:
   - Application name: **LightKPR**
   - Homepage URL: `https://lightkpr.com` (your domain)
   - Application description: **Secure Dead Man's Switch for your digital legacy**
   - Authorization callback URL:
     ```
     https://<your-project-ref>.supabase.co/auth/v1/callback
     ```
4. Click **Register application**

### Step 2: Generate Client Secret

1. In your OAuth App settings, click **Generate a new client secret**
2. **Copy the secret immediately** (you won't see it again)
3. Note the **Client ID** (visible on the page)

### Step 3: Configure in Supabase

1. Go to Supabase Dashboard → **Authentication** → **Providers**
2. Find **GitHub** in the provider list
3. Enable GitHub provider
4. Add credentials:
   - **Client ID**: From GitHub OAuth App
   - **Client Secret**: The secret from Step 2
5. Click **Save**

### GitHub-Specific Notes

- **Email**: GitHub may not provide email if user has it set to private
- **Scope**: We request `user:email` to ensure we get the email
- **Developer-friendly**: Popular with technical users
- **2FA**: Respects user's GitHub 2FA settings

---

## Security Best Practices

### General Security

1. **Use HTTPS only** - Never use OAuth over HTTP
2. **Rotate secrets regularly** - Change client secrets every 6-12 months
3. **Restrict redirect URIs** - Only allow your exact callback URL
4. **Monitor OAuth logs** - Check for suspicious activity
5. **Enable MFA** - Require MFA on provider developer accounts

### Supabase-Specific

1. **Enable email confirmation** even for OAuth users:
   ```sql
   -- In Supabase Dashboard → Authentication → Settings
   Enable email confirmations: ON
   ```

2. **Configure email templates** for OAuth users:
   - Welcome email
   - Magic link (for account recovery)

3. **Set up RLS policies** that work with OAuth users:
   ```sql
   -- OAuth users have the same auth.uid() as email/password users
   CREATE POLICY "Users can view own data"
   ON secrets FOR SELECT
   USING (auth.uid() = user_id);
   ```

### Rate Limiting

Add rate limiting to prevent OAuth abuse:

```typescript
// In Supabase Edge Function or middleware
const rateLimits = {
  google: 100,   // requests per hour
  apple: 100,
  azure: 100,
  github: 100,
};
```

---

## OAuth Flow for LightKPR

### What Happens When User Clicks "Continue with Google"

1. **User clicks button** → `SocialLogin.tsx` calls `supabase.auth.signInWithOAuth()`
2. **Redirect to provider** → User sees Google/Apple/Microsoft/GitHub login page
3. **User authorizes** → Provider asks user to allow LightKPR to access email/profile
4. **Redirect back** → Provider redirects to `https://<project>.supabase.co/auth/v1/callback`
5. **Supabase processes** → Supabase validates OAuth code and creates user session
6. **User redirected** → User lands on `/beacons` page (or specified `redirectTo`)
7. **User authenticated** → `useAuth` hook detects user and app functions normally

### First-Time vs Returning Users

**First-Time OAuth User:**
- New `auth.users` record created
- Email from provider stored
- User metadata populated with provider info
- Welcome email sent (if configured)
- User redirected to `/beacons`

**Returning OAuth User:**
- Existing user recognized by email
- Session created
- Last sign-in timestamp updated
- User redirected to `/beacons`

### Linking Accounts

If a user signs up with email first, then tries OAuth with same email:
- Supabase automatically links the accounts
- User can sign in with either method
- Same user_id used for both

---

## Testing OAuth Integration

### Development Testing

1. **Local testing redirect**:
   ```typescript
   // Update redirectTo for local dev
   redirectTo: 'http://localhost:3000/beacons'
   ```

2. **Add localhost to OAuth apps**:
   - Google: Add `http://localhost:3000`
   - Apple: Not supported (use production domain)
   - Microsoft: Add `http://localhost:3000`
   - GitHub: Add `http://localhost:3000`

3. **Test each provider**:
   ```bash
   # Start local dev server
   npm run dev

   # Test in browser
   # Visit http://localhost:3000/signin
   # Click each social login button
   ```

### Production Testing

1. **Create test accounts** for each provider
2. **Test sign-up flow**:
   - Click "Continue with [Provider]"
   - Authorize the app
   - Verify redirect to `/beacons`
   - Check user appears in Supabase Auth
3. **Test sign-in flow**:
   - Sign out
   - Sign in again with same provider
   - Verify existing user recognized
4. **Test account linking**:
   - Create account with email
   - Sign in with OAuth using same email
   - Verify accounts are linked

### Testing Checklist

- [ ] Google OAuth working
- [ ] Apple OAuth working
- [ ] Microsoft OAuth working
- [ ] GitHub OAuth working
- [ ] First-time signup creates user
- [ ] Returning user sign-in works
- [ ] Email is captured correctly
- [ ] User redirected to `/beacons` after auth
- [ ] User can access protected routes
- [ ] User can sign out
- [ ] Account linking works (email → OAuth)
- [ ] RLS policies work with OAuth users
- [ ] Welcome email sent (if configured)

---

## Troubleshooting

### Common Issues

#### 1. "Redirect URI mismatch" error

**Problem**: OAuth provider rejects the redirect URL

**Solution**:
- Verify callback URL in provider console matches exactly:
  ```
  https://<your-project-ref>.supabase.co/auth/v1/callback
  ```
- No trailing slash
- Must be HTTPS in production
- Check for typos

#### 2. "Invalid client" error

**Problem**: Client ID or Secret incorrect

**Solution**:
- Double-check credentials in Supabase dashboard
- Regenerate secret if needed
- Ensure no extra spaces when pasting

#### 3. "Email not provided" (GitHub)

**Problem**: GitHub user has email set to private

**Solution**:
- Request `user:email` scope (already configured in code)
- Handle case where email is null:
  ```typescript
  if (!user.email) {
    // Prompt user to provide email
  }
  ```

#### 4. Apple Sign In not working on localhost

**Problem**: Apple doesn't allow localhost for development

**Solution**:
- Use a staging domain with HTTPS
- Or test directly in production
- Or use ngrok/tunneling service

#### 5. User stuck on provider login page

**Problem**: User never redirected back

**Solution**:
- Check browser console for errors
- Verify redirect URI in provider console
- Check Supabase logs for errors
- Ensure cookies are enabled

### Debugging OAuth Flow

```typescript
// Add logging to SocialLogin component
const handleSocialLogin = async (provider) => {
  console.log('Starting OAuth flow:', provider);

  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/beacons`,
      },
    });

    console.log('OAuth response:', { data, error });

    if (error) throw error;
  } catch (err) {
    console.error('OAuth error:', err);
  }
};
```

### Checking Supabase Logs

1. Go to Supabase Dashboard → **Logs** → **Auth Logs**
2. Filter by error level
3. Look for OAuth-related errors
4. Common errors:
   - `invalid_grant` - Bad credentials
   - `redirect_uri_mismatch` - URL mismatch
   - `access_denied` - User denied access

---

## Advanced Configuration

### Customizing OAuth Scopes

If you need additional data from providers:

```typescript
// In SocialLogin.tsx
await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    scopes: 'email profile https://www.googleapis.com/auth/calendar.readonly',
    // ⚠️ More scopes may require OAuth app verification
  },
});
```

### Storing Provider Metadata

OAuth providers return additional user info:

```typescript
// Access in user object
const { data: { user } } = await supabase.auth.getUser();

console.log(user.app_metadata.provider); // 'google', 'apple', etc.
console.log(user.user_metadata); // Name, avatar, etc. from provider
```

### Pre-filling User Profile

Use OAuth data to pre-fill user profile:

```typescript
// After OAuth login
const { data: { user } } = await supabase.auth.getUser();

if (user?.user_metadata) {
  // Update user profile with OAuth data
  await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      full_name: user.user_metadata.full_name,
      avatar_url: user.user_metadata.avatar_url,
    });
}
```

---

## Production Deployment Checklist

Before enabling OAuth in production:

### Provider Setup
- [ ] Google OAuth app created and verified
- [ ] Apple Services ID configured with private key
- [ ] Microsoft Azure app registered
- [ ] GitHub OAuth app created
- [ ] All redirect URIs use production domain
- [ ] All redirect URIs use HTTPS

### Supabase Configuration
- [ ] All providers enabled in Supabase dashboard
- [ ] Correct credentials added for each provider
- [ ] Email confirmations configured
- [ ] Welcome email template customized
- [ ] RLS policies tested with OAuth users

### Security
- [ ] Client secrets stored securely
- [ ] No secrets committed to git
- [ ] OAuth apps use restrictive redirect URIs
- [ ] Rate limiting configured
- [ ] Monitoring/logging enabled

### Testing
- [ ] All providers tested in production
- [ ] Sign-up flow works
- [ ] Sign-in flow works
- [ ] Account linking works
- [ ] Error handling works
- [ ] Mobile browsers tested

### Legal/Compliance
- [ ] Privacy policy updated to mention OAuth providers
- [ ] Terms of service updated
- [ ] User consent flow compliant with GDPR/CCPA
- [ ] Data processing agreements reviewed

---

## FAQ

### Q: Can users sign in with multiple providers?

**A**: Yes, Supabase automatically links accounts with the same email address. A user can sign up with Google, then later sign in with Microsoft if they use the same email.

### Q: What happens if provider email changes?

**A**: The user would need to contact support. Consider implementing email change verification.

### Q: Can I disable email/password auth and only use OAuth?

**A**: Yes, but not recommended for security app. Always provide a fallback authentication method.

### Q: Do OAuth users need to confirm their email?

**A**: Emails from OAuth providers are pre-verified. However, you can still send a welcome email for consistency.

### Q: How do I handle users who revoke access?

**A**: User's session will expire, but their account remains. They can re-authorize anytime.

### Q: What if a provider shuts down?

**A**: User can still access account via email/password or another OAuth provider (if email matches).

---

## Next Steps

After setting up OAuth:

1. **Test thoroughly** - Try each provider multiple times
2. **Monitor analytics** - Track which providers users prefer
3. **Gather feedback** - Ask users about their login experience
4. **Add more providers** - Consider LinkedIn, GitLab if user base requests
5. **Implement SSO** - For enterprise customers (Okta, SAML)

---

## Support Resources

- [Supabase Auth Documentation](https://supabase.com/docs/guides/auth)
- [Google OAuth Docs](https://developers.google.com/identity/protocols/oauth2)
- [Apple Sign In Docs](https://developer.apple.com/sign-in-with-apple/)
- [Microsoft Identity Docs](https://docs.microsoft.com/en-us/azure/active-directory/develop/)
- [GitHub OAuth Docs](https://docs.github.com/en/developers/apps/building-oauth-apps)

---

**Created:** 2025-11-17
**Feature Implementation:** Phase 3 - OAuth Social Login
**Status:** Ready for Configuration ✅
