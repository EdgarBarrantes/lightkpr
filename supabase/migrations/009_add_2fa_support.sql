-- Migration: Add Two-Factor Authentication Support
-- This migration adds tables and columns for TOTP and WebAuthn 2FA

-- Add 2FA columns to user metadata (managed by Supabase Auth)
-- Note: We'll store 2FA state in a separate table for better control

-- Create table for TOTP secrets
CREATE TABLE IF NOT EXISTS totp_secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  secret text NOT NULL,
  enabled boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  verified_at timestamp with time zone,
  UNIQUE(user_id)
);

-- Create table for WebAuthn credentials (hardware keys)
CREATE TABLE IF NOT EXISTS webauthn_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  credential_id text NOT NULL,
  public_key text NOT NULL,
  counter bigint DEFAULT 0,
  name text,
  created_at timestamp with time zone DEFAULT now(),
  last_used_at timestamp with time zone,
  UNIQUE(credential_id)
);

-- Create table for backup codes
CREATE TABLE IF NOT EXISTS backup_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  used boolean DEFAULT false,
  used_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_totp_secrets_user_id ON totp_secrets(user_id);
CREATE INDEX IF NOT EXISTS idx_webauthn_credentials_user_id ON webauthn_credentials(user_id);
CREATE INDEX IF NOT EXISTS idx_webauthn_credentials_credential_id ON webauthn_credentials(credential_id);
CREATE INDEX IF NOT EXISTS idx_backup_codes_user_id ON backup_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_backup_codes_used ON backup_codes(user_id, used) WHERE used = false;

-- Enable Row Level Security
ALTER TABLE totp_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE webauthn_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE backup_codes ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for totp_secrets
CREATE POLICY "Users can view their own TOTP secrets"
  ON totp_secrets FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own TOTP secrets"
  ON totp_secrets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own TOTP secrets"
  ON totp_secrets FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own TOTP secrets"
  ON totp_secrets FOR DELETE
  USING (auth.uid() = user_id);

-- Create RLS policies for webauthn_credentials
CREATE POLICY "Users can view their own WebAuthn credentials"
  ON webauthn_credentials FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own WebAuthn credentials"
  ON webauthn_credentials FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own WebAuthn credentials"
  ON webauthn_credentials FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own WebAuthn credentials"
  ON webauthn_credentials FOR DELETE
  USING (auth.uid() = user_id);

-- Create RLS policies for backup_codes
CREATE POLICY "Users can view their own backup codes"
  ON backup_codes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own backup codes"
  ON backup_codes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own backup codes"
  ON backup_codes FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own backup codes"
  ON backup_codes FOR DELETE
  USING (auth.uid() = user_id);

-- Create function to check if user has 2FA enabled
CREATE OR REPLACE FUNCTION has_2fa_enabled(p_user_id uuid)
RETURNS boolean AS $$
DECLARE
  v_totp_enabled boolean;
  v_webauthn_count int;
BEGIN
  -- Check if TOTP is enabled
  SELECT enabled INTO v_totp_enabled
  FROM totp_secrets
  WHERE user_id = p_user_id AND enabled = true
  LIMIT 1;

  -- Check if user has WebAuthn credentials
  SELECT COUNT(*) INTO v_webauthn_count
  FROM webauthn_credentials
  WHERE user_id = p_user_id;

  RETURN COALESCE(v_totp_enabled, false) OR v_webauthn_count > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to generate backup codes (returns count of codes generated)
CREATE OR REPLACE FUNCTION generate_backup_codes(p_user_id uuid, p_code_hashes text[])
RETURNS int AS $$
DECLARE
  v_code_hash text;
  v_count int := 0;
BEGIN
  -- Delete existing unused backup codes
  DELETE FROM backup_codes
  WHERE user_id = p_user_id AND used = false;

  -- Insert new backup codes
  FOREACH v_code_hash IN ARRAY p_code_hashes
  LOOP
    INSERT INTO backup_codes (user_id, code_hash)
    VALUES (p_user_id, v_code_hash);
    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to verify and consume a backup code
CREATE OR REPLACE FUNCTION verify_backup_code(p_user_id uuid, p_code_hash text)
RETURNS boolean AS $$
DECLARE
  v_code_id uuid;
BEGIN
  -- Find unused backup code
  SELECT id INTO v_code_id
  FROM backup_codes
  WHERE user_id = p_user_id
    AND code_hash = p_code_hash
    AND used = false
  LIMIT 1;

  IF v_code_id IS NULL THEN
    RETURN false;
  END IF;

  -- Mark code as used
  UPDATE backup_codes
  SET used = true, used_at = now()
  WHERE id = v_code_id;

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON totp_secrets TO authenticated;
GRANT ALL ON webauthn_credentials TO authenticated;
GRANT ALL ON backup_codes TO authenticated;
GRANT EXECUTE ON FUNCTION has_2fa_enabled TO authenticated;
GRANT EXECUTE ON FUNCTION generate_backup_codes TO authenticated;
GRANT EXECUTE ON FUNCTION verify_backup_code TO authenticated;
