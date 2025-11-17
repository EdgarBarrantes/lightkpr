-- Migration: Enhance Secret Shares Tracking
-- Date: 2025-11-17
-- Description: Adds columns and functions to support share assignment and delivery

-- Add columns to secret_shares if they don't exist
ALTER TABLE secret_shares
ADD COLUMN IF NOT EXISTS is_delivered boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS delivery_method text CHECK (delivery_method IN ('email', 'manual', 'qr')),
ADD COLUMN IF NOT EXISTS email_sent_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS email_opened_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS downloaded_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS notes text;

-- Add index for querying delivered shares
CREATE INDEX IF NOT EXISTS idx_secret_shares_delivered ON secret_shares(is_delivered);

-- Function to mark share as delivered
CREATE OR REPLACE FUNCTION mark_share_delivered(
  p_share_id uuid,
  p_delivery_method text DEFAULT 'email'
)
RETURNS boolean AS $$
BEGIN
  UPDATE secret_shares
  SET
    is_delivered = true,
    delivery_method = p_delivery_method,
    email_sent_at = CASE WHEN p_delivery_method = 'email' THEN now() ELSE email_sent_at END
  WHERE id = p_share_id;

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get share assignment status for a secret
CREATE OR REPLACE FUNCTION get_secret_share_status(p_secret_id uuid)
RETURNS TABLE (
  total_shares integer,
  assigned_shares integer,
  delivered_shares integer,
  pending_shares integer
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    s.total_shares,
    COALESCE((SELECT COUNT(*) FROM secret_shares WHERE secret_id = p_secret_id), 0)::integer as assigned_shares,
    COALESCE((SELECT COUNT(*) FROM secret_shares WHERE secret_id = p_secret_id AND is_delivered = true), 0)::integer as delivered_shares,
    COALESCE((SELECT COUNT(*) FROM secret_shares WHERE secret_id = p_secret_id AND is_delivered = false), 0)::integer as pending_shares
  FROM secrets s
  WHERE s.id = p_secret_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to send share to contact (creates notification)
CREATE OR REPLACE FUNCTION send_share_to_contact(
  p_secret_id uuid,
  p_contact_id uuid,
  p_share_number integer,
  p_share_data text
)
RETURNS uuid AS $$
DECLARE
  v_notification_id uuid;
  v_contact_email text;
  v_contact_name text;
  v_secret_description text;
  v_user_email text;
  v_share_id uuid;
BEGIN
  -- Get contact info
  SELECT email, full_name INTO v_contact_email, v_contact_name
  FROM contacts
  WHERE id = p_contact_id;

  -- Get secret info
  SELECT s.description, u.email
  INTO v_secret_description, v_user_email
  FROM secrets s
  JOIN auth.users u ON s.user_id = u.id
  WHERE s.id = p_secret_id;

  -- Create or update secret_share record
  INSERT INTO secret_shares (
    secret_id,
    contact_id,
    share_number,
    share_data,
    is_delivered,
    delivery_method
  ) VALUES (
    p_secret_id,
    p_contact_id,
    p_share_number,
    p_share_data,
    false,
    'email'
  )
  ON CONFLICT (secret_id, contact_id)
  DO UPDATE SET
    share_number = EXCLUDED.share_number,
    share_data = EXCLUDED.share_data,
    updated_at = now()
  RETURNING id INTO v_share_id;

  -- Create notification
  INSERT INTO notifications (
    secret_id,
    contact_id,
    notification_type,
    recipient_email,
    recipient_name,
    subject,
    body_text,
    status
  ) VALUES (
    p_secret_id,
    p_contact_id,
    'share_delivered',
    v_contact_email,
    v_contact_name,
    'LightKPR: You''ve Received a Secret Share',
    'Dear ' || v_contact_name || ',' || E'\n\n' ||
    v_user_email || ' has entrusted you with a secret share for: ' || v_secret_description || E'\n\n' ||
    'This share is part of a Shamir Secret Sharing scheme. You will need to combine your share with shares from other trusted contacts to recover the protected information.' || E'\n\n' ||
    'Your Share Number: ' || p_share_number || E'\n\n' ||
    'Your Share Data:' || E'\n' ||
    p_share_data || E'\n\n' ||
    'IMPORTANT INSTRUCTIONS:' || E'\n' ||
    '1. Keep this share secure and private' || E'\n' ||
    '2. Do not share it with others unless necessary for recovery' || E'\n' ||
    '3. You may also scan the QR code attached to this email' || E'\n' ||
    '4. To recover the secret, visit: ' || current_setting('app.settings.site_url', true) || '/restore' || E'\n\n' ||
    'This share will only be needed if ' || v_user_email || ' is unable to check in according to their schedule.' || E'\n\n' ||
    'Best regards,' || E'\n' ||
    'The LightKPR System',
    'pending'
  ) RETURNING id INTO v_notification_id;

  -- Mark share as pending delivery
  UPDATE secret_shares
  SET is_delivered = false
  WHERE id = v_share_id;

  RETURN v_notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get unassigned share numbers for a secret
CREATE OR REPLACE FUNCTION get_available_share_numbers(p_secret_id uuid)
RETURNS integer[] AS $$
DECLARE
  v_total_shares integer;
  v_assigned_numbers integer[];
  v_available_numbers integer[];
  i integer;
BEGIN
  -- Get total shares for this secret
  SELECT total_shares INTO v_total_shares
  FROM secrets
  WHERE id = p_secret_id;

  -- Get already assigned share numbers
  SELECT ARRAY_AGG(share_number)
  INTO v_assigned_numbers
  FROM secret_shares
  WHERE secret_id = p_secret_id;

  -- If no shares assigned yet, return all numbers
  IF v_assigned_numbers IS NULL THEN
    v_available_numbers := ARRAY(SELECT generate_series(1, v_total_shares));
    RETURN v_available_numbers;
  END IF;

  -- Find available numbers
  FOR i IN 1..v_total_shares LOOP
    IF NOT (i = ANY(v_assigned_numbers)) THEN
      v_available_numbers := array_append(v_available_numbers, i);
    END IF;
  END LOOP;

  RETURN v_available_numbers;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comments
COMMENT ON COLUMN secret_shares.is_delivered IS 'Whether the share has been delivered to the contact';
COMMENT ON COLUMN secret_shares.delivery_method IS 'How the share was delivered (email, manual, qr)';
COMMENT ON FUNCTION mark_share_delivered IS 'Marks a share as delivered';
COMMENT ON FUNCTION get_secret_share_status IS 'Gets assignment status for a secret';
COMMENT ON FUNCTION send_share_to_contact IS 'Sends a share to a contact via email';
COMMENT ON FUNCTION get_available_share_numbers IS 'Returns list of unassigned share numbers';
