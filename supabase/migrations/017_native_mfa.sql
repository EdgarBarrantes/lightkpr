-- Migration 017: Native multi-factor authentication
-- Date: 2026-09-18
--
-- The previous "2FA" stored TOTP secrets in a user-readable table and verified codes in
-- the browser, so it protected nothing. Two-factor authentication now uses Supabase Auth
-- MFA (TOTP), which is verified by the auth server. This migration drops the old tables
-- and adds a restrictive policy that requires an AAL2 session for users who have a
-- verified factor. Idempotent.

-- Drop the client-side implementation
DROP FUNCTION IF EXISTS has_2fa_enabled(uuid);
DROP FUNCTION IF EXISTS generate_backup_codes(uuid, text[]);
DROP FUNCTION IF EXISTS verify_backup_code(uuid, text);
DROP TABLE IF EXISTS backup_codes;
DROP TABLE IF EXISTS webauthn_credentials;
DROP TABLE IF EXISTS totp_secrets;

-- ---------------------------------------------------------------------------
-- 9b. Enforce MFA at the data layer
-- ---------------------------------------------------------------------------
-- Users who have enrolled a verified TOTP factor must present an AAL2 session (i.e. have
-- completed the second factor) before they can read or change their sensitive data. This
-- backs up the client-side gate in ProtectedRoute with a server-side rule.
CREATE OR REPLACE FUNCTION mfa_satisfied()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    COALESCE((auth.jwt() ->> 'aal') = 'aal2', false)
    OR NOT EXISTS (
      SELECT 1 FROM auth.mfa_factors f
      WHERE f.user_id = auth.uid() AND f.status = 'verified'
    )
    OR auth.uid() IS NULL;
$$;

DO $$
DECLARE
  t text;
BEGIN
  IF to_regclass('auth.mfa_factors') IS NULL THEN
    RETURN;
  END IF;
  FOREACH t IN ARRAY ARRAY['secrets', 'secret_shares', 'contacts', 'secret_files', 'contact_documents', 'user_documents', 'subscriptions', 'payment_history']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "MFA required" ON %I', t);
    EXECUTE format('CREATE POLICY "MFA required" ON %I AS RESTRICTIVE FOR ALL USING (mfa_satisfied()) WITH CHECK (mfa_satisfied())', t);
  END LOOP;
END $$;

GRANT EXECUTE ON FUNCTION mfa_satisfied() TO anon, authenticated;
