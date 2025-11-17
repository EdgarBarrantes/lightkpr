-- Migration: Create Contacts/Beneficiaries System
-- Date: 2025-11-17
-- Description: Creates tables for managing trusted contacts and beneficiaries who receive secret shares

-- Create contacts table
CREATE TABLE IF NOT EXISTS contacts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  relationship text, -- e.g., "spouse", "child", "attorney", "executor", "friend"
  notes text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Create secret_shares table to track which shares are assigned to which contacts
CREATE TABLE IF NOT EXISTS secret_shares (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  secret_id uuid REFERENCES secrets(id) ON DELETE CASCADE NOT NULL,
  contact_id uuid REFERENCES contacts(id) ON DELETE CASCADE NOT NULL,
  share_number integer NOT NULL, -- Which share (1 to total_shares)
  share_data text NOT NULL, -- Encrypted share data (stored securely)
  qr_code_url text, -- URL to QR code image if stored
  sent_at timestamp with time zone,
  delivered_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(secret_id, share_number), -- Each share number can only be assigned once per secret
  UNIQUE(secret_id, contact_id) -- Each contact can only get one share per secret
);

-- Create notification_preferences table
CREATE TABLE IF NOT EXISTS notification_preferences (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  contact_id uuid REFERENCES contacts(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  notify_on_check_in_reminder boolean DEFAULT true,
  notify_on_missed_check_in boolean DEFAULT true,
  notify_on_emergency_release boolean DEFAULT true,
  email_enabled boolean DEFAULT true,
  sms_enabled boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(contact_id, user_id)
);

-- Enable RLS
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE secret_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies for contacts
CREATE POLICY "Users can view their own contacts"
  ON contacts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own contacts"
  ON contacts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own contacts"
  ON contacts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own contacts"
  ON contacts FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for secret_shares
CREATE POLICY "Users can view shares for their secrets"
  ON secret_shares FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM secrets
      WHERE secrets.id = secret_shares.secret_id
      AND secrets.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create shares for their secrets"
  ON secret_shares FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM secrets
      WHERE secrets.id = secret_shares.secret_id
      AND secrets.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update shares for their secrets"
  ON secret_shares FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM secrets
      WHERE secrets.id = secret_shares.secret_id
      AND secrets.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete shares for their secrets"
  ON secret_shares FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM secrets
      WHERE secrets.id = secret_shares.secret_id
      AND secrets.user_id = auth.uid()
    )
  );

-- RLS Policies for notification_preferences
CREATE POLICY "Users can view their notification preferences"
  ON notification_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their notification preferences"
  ON notification_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their notification preferences"
  ON notification_preferences FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their notification preferences"
  ON notification_preferences FOR DELETE
  USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_contacts_user_id ON contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email);
CREATE INDEX IF NOT EXISTS idx_contacts_is_active ON contacts(is_active);
CREATE INDEX IF NOT EXISTS idx_secret_shares_secret_id ON secret_shares(secret_id);
CREATE INDEX IF NOT EXISTS idx_secret_shares_contact_id ON secret_shares(contact_id);
CREATE INDEX IF NOT EXISTS idx_notification_preferences_contact_id ON notification_preferences(contact_id);

-- Function to get contact count for a user (for plan limits)
CREATE OR REPLACE FUNCTION get_contact_count(p_user_id uuid)
RETURNS integer AS $$
DECLARE
  contact_count integer;
BEGIN
  SELECT COUNT(*) INTO contact_count
  FROM contacts
  WHERE user_id = p_user_id
    AND is_active = true;

  RETURN contact_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user has reached contact limit
CREATE OR REPLACE FUNCTION check_contact_limit(p_user_id uuid)
RETURNS boolean AS $$
DECLARE
  current_count integer;
  max_contacts integer;
  user_plan text;
BEGIN
  -- Get user's plan
  SELECT
    COALESCE(
      (SELECT plan_type FROM subscriptions WHERE user_id = p_user_id AND status = 'active' ORDER BY created_at DESC LIMIT 1),
      'free'
    ) INTO user_plan;

  -- Set max contacts based on plan
  max_contacts := CASE user_plan
    WHEN 'free' THEN 10
    WHEN 'lite' THEN 20
    WHEN 'unlimited' THEN 200
    ELSE 10
  END;

  -- Get current count
  current_count := get_contact_count(p_user_id);

  -- Return true if under limit
  RETURN current_count < max_contacts;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers to auto-update updated_at
CREATE TRIGGER update_contacts_updated_at
  BEFORE UPDATE ON contacts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_preferences_updated_at
  BEFORE UPDATE ON notification_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE contacts IS 'Stores trusted contacts/beneficiaries who receive secret shares';
COMMENT ON TABLE secret_shares IS 'Maps which shares are assigned to which contacts';
COMMENT ON TABLE notification_preferences IS 'Contact notification settings for check-ins and alerts';
COMMENT ON FUNCTION get_contact_count IS 'Returns the number of active contacts for a user';
COMMENT ON FUNCTION check_contact_limit IS 'Checks if user can add more contacts based on their plan';
