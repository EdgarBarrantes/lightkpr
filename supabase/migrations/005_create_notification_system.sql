-- Migration: Create Email Notification System
-- Date: 2025-11-17
-- Description: Creates tables and functions for email notification system including
--              check-in reminders, missed check-in alerts, and emergency notifications

-- Create notification_types enum
CREATE TYPE notification_type AS ENUM (
  'check_in_reminder',
  'missed_check_in_alert',
  'emergency_release',
  'welcome_email',
  'share_delivered',
  'contact_added'
);

-- Create notification_status enum
CREATE TYPE notification_status AS ENUM (
  'pending',
  'sent',
  'delivered',
  'failed',
  'bounced'
);

-- Create notifications table (queue of notifications to send)
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  secret_id uuid REFERENCES secrets(id) ON DELETE CASCADE,
  contact_id uuid REFERENCES contacts(id) ON DELETE CASCADE,
  notification_type notification_type NOT NULL,
  recipient_email text NOT NULL,
  recipient_name text,
  subject text NOT NULL,
  body_text text NOT NULL,
  body_html text,
  status notification_status DEFAULT 'pending',
  scheduled_for timestamp with time zone DEFAULT now(),
  sent_at timestamp with time zone,
  delivered_at timestamp with time zone,
  error_message text,
  retry_count integer DEFAULT 0,
  max_retries integer DEFAULT 3,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Create notification_logs table (historical record of all notifications)
CREATE TABLE IF NOT EXISTS notification_logs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  notification_id uuid REFERENCES notifications(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  secret_id uuid REFERENCES secrets(id) ON DELETE CASCADE,
  contact_id uuid REFERENCES contacts(id) ON DELETE CASCADE,
  notification_type notification_type NOT NULL,
  recipient_email text NOT NULL,
  status notification_status NOT NULL,
  sent_at timestamp with time zone,
  error_message text,
  created_at timestamp with time zone DEFAULT now()
);

-- Create scheduled_reminders table (tracks recurring check-in reminders)
CREATE TABLE IF NOT EXISTS scheduled_reminders (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  secret_id uuid REFERENCES secrets(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  next_reminder_at timestamp with time zone NOT NULL,
  reminder_frequency_days integer NOT NULL,
  is_active boolean DEFAULT true,
  last_sent_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(secret_id)
);

-- Enable RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_reminders ENABLE ROW LEVEL SECURITY;

-- RLS Policies for notifications
CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can insert notifications"
  ON notifications FOR INSERT
  WITH CHECK (true); -- System/service role can insert

CREATE POLICY "System can update notifications"
  ON notifications FOR UPDATE
  USING (true); -- System/service role can update

-- RLS Policies for notification_logs
CREATE POLICY "Users can view their notification logs"
  ON notification_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can insert notification logs"
  ON notification_logs FOR INSERT
  WITH CHECK (true);

-- RLS Policies for scheduled_reminders
CREATE POLICY "Users can view their scheduled reminders"
  ON scheduled_reminders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their scheduled reminders"
  ON scheduled_reminders FOR ALL
  USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_scheduled_for ON notifications(scheduled_for);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_notification_logs_user_id ON notification_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_created_at ON notification_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_scheduled_reminders_next_reminder ON scheduled_reminders(next_reminder_at);
CREATE INDEX IF NOT EXISTS idx_scheduled_reminders_secret_id ON scheduled_reminders(secret_id);

-- Function to create a check-in reminder notification
CREATE OR REPLACE FUNCTION create_check_in_reminder(
  p_secret_id uuid,
  p_user_id uuid
)
RETURNS uuid AS $$
DECLARE
  v_notification_id uuid;
  v_user_email text;
  v_secret_description text;
BEGIN
  -- Get user email
  SELECT email INTO v_user_email
  FROM auth.users
  WHERE id = p_user_id;

  -- Get secret description
  SELECT description INTO v_secret_description
  FROM secrets
  WHERE id = p_secret_id;

  -- Create notification
  INSERT INTO notifications (
    user_id,
    secret_id,
    notification_type,
    recipient_email,
    subject,
    body_text,
    status
  ) VALUES (
    p_user_id,
    p_secret_id,
    'check_in_reminder',
    v_user_email,
    'LightKPR: Time for Your Wellness Check-In',
    'Hi there,' || E'\n\n' ||
    'This is a reminder to check in for your protected secret: ' || v_secret_description || E'\n\n' ||
    'Click here to check in: ' || current_setting('app.settings.site_url', true) || '/beacons' || E'\n\n' ||
    'If you do not check in by the deadline, your trusted contacts will be notified.' || E'\n\n' ||
    'Best regards,' || E'\n' ||
    'The LightKPR Team',
    'pending'
  ) RETURNING id INTO v_notification_id;

  RETURN v_notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create missed check-in alert for contacts
CREATE OR REPLACE FUNCTION create_missed_check_in_alert(
  p_secret_id uuid,
  p_contact_id uuid
)
RETURNS uuid AS $$
DECLARE
  v_notification_id uuid;
  v_contact_email text;
  v_contact_name text;
  v_secret_description text;
  v_user_email text;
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
    'missed_check_in_alert',
    v_contact_email,
    v_contact_name,
    'LightKPR: Missed Check-In Alert',
    'Dear ' || v_contact_name || ',' || E'\n\n' ||
    'This is an automated alert from LightKPR.' || E'\n\n' ||
    v_user_email || ' has missed their scheduled wellness check-in for: ' || v_secret_description || E'\n\n' ||
    'You have been designated as a trusted contact. Please reach out to confirm their well-being.' || E'\n\n' ||
    'This is a precautionary measure and may not indicate an emergency.' || E'\n\n' ||
    'Best regards,' || E'\n' ||
    'The LightKPR System',
    'pending'
  ) RETURNING id INTO v_notification_id;

  RETURN v_notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create emergency release notification
CREATE OR REPLACE FUNCTION create_emergency_release_notification(
  p_secret_id uuid,
  p_contact_id uuid,
  p_share_data text
)
RETURNS uuid AS $$
DECLARE
  v_notification_id uuid;
  v_contact_email text;
  v_contact_name text;
  v_secret_description text;
BEGIN
  -- Get contact info
  SELECT email, full_name INTO v_contact_email, v_contact_name
  FROM contacts
  WHERE id = p_contact_id;

  -- Get secret description
  SELECT description INTO v_secret_description
  FROM secrets
  WHERE id = p_secret_id;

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
    'emergency_release',
    v_contact_email,
    v_contact_name,
    'LightKPR: URGENT - Emergency Secret Share Released',
    'URGENT: Emergency Release' || E'\n\n' ||
    'Dear ' || v_contact_name || ',' || E'\n\n' ||
    'Due to missed check-ins, an emergency release has been triggered for: ' || v_secret_description || E'\n\n' ||
    'Your secret share is attached to this email. You will need to combine it with shares from other designated contacts to recover the protected information.' || E'\n\n' ||
    'Instructions for recovery: ' || current_setting('app.settings.site_url', true) || '/restore' || E'\n\n' ||
    'This is a critical notification. Please take appropriate action.' || E'\n\n' ||
    'The LightKPR System',
    'pending'
  ) RETURNING id INTO v_notification_id;

  RETURN v_notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to process pending notifications (called by cron/background job)
CREATE OR REPLACE FUNCTION process_pending_notifications()
RETURNS integer AS $$
DECLARE
  v_processed_count integer := 0;
  v_notification record;
BEGIN
  -- Get pending notifications that are due
  FOR v_notification IN
    SELECT * FROM notifications
    WHERE status = 'pending'
    AND scheduled_for <= now()
    AND retry_count < max_retries
    ORDER BY scheduled_for ASC
    LIMIT 100
  LOOP
    -- Mark as sent (actual email sending would be done by application layer)
    UPDATE notifications
    SET status = 'sent',
        sent_at = now(),
        updated_at = now()
    WHERE id = v_notification.id;

    -- Log the notification
    INSERT INTO notification_logs (
      notification_id,
      user_id,
      secret_id,
      contact_id,
      notification_type,
      recipient_email,
      status,
      sent_at
    ) VALUES (
      v_notification.id,
      v_notification.user_id,
      v_notification.secret_id,
      v_notification.contact_id,
      v_notification.notification_type,
      v_notification.recipient_email,
      'sent',
      now()
    );

    v_processed_count := v_processed_count + 1;
  END LOOP;

  RETURN v_processed_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check for secrets needing check-in reminders
CREATE OR REPLACE FUNCTION check_secrets_needing_reminders()
RETURNS integer AS $$
DECLARE
  v_reminder_count integer := 0;
  v_secret record;
BEGIN
  -- Find secrets that need reminders (24 hours before check-in deadline)
  FOR v_secret IN
    SELECT s.id, s.user_id, s.description, s.last_check_in, s.check_in_interval
    FROM secrets s
    WHERE s.is_revealed = false
    AND (s.last_check_in + s.check_in_interval - INTERVAL '1 day') <= now()
    AND NOT EXISTS (
      -- Don't send if already sent in last 12 hours
      SELECT 1 FROM notifications
      WHERE secret_id = s.id
      AND notification_type = 'check_in_reminder'
      AND created_at > now() - INTERVAL '12 hours'
    )
  LOOP
    -- Create check-in reminder
    PERFORM create_check_in_reminder(v_secret.id, v_secret.user_id);
    v_reminder_count := v_reminder_count + 1;
  END LOOP;

  RETURN v_reminder_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check for missed check-ins and alert contacts
CREATE OR REPLACE FUNCTION check_missed_check_ins_and_alert()
RETURNS integer AS $$
DECLARE
  v_alert_count integer := 0;
  v_secret record;
  v_contact record;
BEGIN
  -- Find secrets that have missed their check-in deadline
  FOR v_secret IN
    SELECT id, user_id, description
    FROM secrets
    WHERE is_revealed = false
    AND (last_check_in + check_in_interval) < now()
    AND NOT EXISTS (
      -- Don't alert if already alerted
      SELECT 1 FROM notifications
      WHERE secret_id = secrets.id
      AND notification_type = 'missed_check_in_alert'
      AND created_at > (last_check_in + check_in_interval)
    )
  LOOP
    -- Get all active contacts for this secret's owner
    FOR v_contact IN
      SELECT id FROM contacts
      WHERE user_id = v_secret.user_id
      AND is_active = true
    LOOP
      -- Create missed check-in alert for each contact
      PERFORM create_missed_check_in_alert(v_secret.id, v_contact.id);
      v_alert_count := v_alert_count + 1;
    END LOOP;
  END LOOP;

  RETURN v_alert_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update updated_at timestamp
CREATE TRIGGER update_notifications_updated_at
  BEFORE UPDATE ON notifications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_scheduled_reminders_updated_at
  BEFORE UPDATE ON scheduled_reminders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Set up app settings for site URL (used in email templates)
ALTER DATABASE postgres SET app.settings.site_url TO 'https://lightkpr.com';

-- Comments for documentation
COMMENT ON TABLE notifications IS 'Queue of email notifications to be sent';
COMMENT ON TABLE notification_logs IS 'Historical log of all sent notifications';
COMMENT ON TABLE scheduled_reminders IS 'Recurring check-in reminders for secrets';
COMMENT ON FUNCTION create_check_in_reminder IS 'Creates a check-in reminder notification for a user';
COMMENT ON FUNCTION create_missed_check_in_alert IS 'Creates missed check-in alert for a contact';
COMMENT ON FUNCTION create_emergency_release_notification IS 'Creates emergency secret release notification';
COMMENT ON FUNCTION process_pending_notifications IS 'Processes pending notifications (called by cron)';
COMMENT ON FUNCTION check_secrets_needing_reminders IS 'Checks for secrets needing check-in reminders';
COMMENT ON FUNCTION check_missed_check_ins_and_alert IS 'Checks for missed check-ins and alerts contacts';
