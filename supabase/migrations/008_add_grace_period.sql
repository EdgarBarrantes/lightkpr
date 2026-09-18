-- Migration 008: Add Grace Period to Secrets
-- This allows users to set a buffer period between missed check-in and automatic release

-- Add grace_period_days column to secrets table
ALTER TABLE secrets
ADD COLUMN IF NOT EXISTS grace_period_days integer DEFAULT 7 CHECK (grace_period_days >= 0 AND grace_period_days <= 365);

-- Add grace_period_warning_sent column to track if warning was sent
ALTER TABLE secrets
ADD COLUMN IF NOT EXISTS grace_period_warning_sent boolean DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN secrets.grace_period_days IS 'Number of days to wait after missed check-in before automatically releasing secret. Default is 7 days.';
COMMENT ON COLUMN secrets.grace_period_warning_sent IS 'Whether a warning email has been sent during the grace period.';

-- Update existing secrets to have 7-day grace period
UPDATE secrets SET grace_period_days = 7 WHERE grace_period_days IS NULL;

-- Create function to check if secret is in grace period
CREATE OR REPLACE FUNCTION is_in_grace_period(p_secret_id uuid)
RETURNS boolean AS $$
DECLARE
  v_last_check_in timestamp with time zone;
  v_check_in_interval interval;
  v_grace_period_days integer;
  v_deadline timestamp with time zone;
BEGIN
  -- Get secret details
  SELECT
    last_check_in,
    check_in_interval::interval,
    grace_period_days
  INTO
    v_last_check_in,
    v_check_in_interval,
    v_grace_period_days
  FROM secrets
  WHERE id = p_secret_id;

  -- If no check-in recorded yet, not in grace period
  IF v_last_check_in IS NULL THEN
    RETURN false;
  END IF;

  -- Calculate deadline (last check-in + interval + grace period)
  v_deadline := v_last_check_in + v_check_in_interval + (v_grace_period_days || ' days')::interval;

  -- Check if we're past the check-in time but within grace period
  IF now() > (v_last_check_in + v_check_in_interval) AND now() < v_deadline THEN
    RETURN true;
  ELSE
    RETURN false;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to check if grace period has expired
CREATE OR REPLACE FUNCTION has_grace_period_expired(p_secret_id uuid)
RETURNS boolean AS $$
DECLARE
  v_last_check_in timestamp with time zone;
  v_check_in_interval interval;
  v_grace_period_days integer;
  v_deadline timestamp with time zone;
BEGIN
  -- Get secret details
  SELECT
    last_check_in,
    check_in_interval::interval,
    grace_period_days
  INTO
    v_last_check_in,
    v_check_in_interval,
    v_grace_period_days
  FROM secrets
  WHERE id = p_secret_id;

  -- If no check-in recorded yet, not expired
  IF v_last_check_in IS NULL THEN
    RETURN false;
  END IF;

  -- Calculate deadline
  v_deadline := v_last_check_in + v_check_in_interval + (v_grace_period_days || ' days')::interval;

  -- Check if we're past the deadline
  RETURN now() > v_deadline;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update the check_missed_check_ins_and_alert function to respect grace period
-- (005 declared this function RETURNS integer; the return type changes here, so drop it first)
DROP FUNCTION IF EXISTS check_missed_check_ins_and_alert();
CREATE OR REPLACE FUNCTION check_missed_check_ins_and_alert()
RETURNS void AS $$
DECLARE
  v_secret RECORD;
  v_in_grace_period boolean;
  v_grace_expired boolean;
BEGIN
  -- Loop through all active secrets
  FOR v_secret IN
    SELECT id, user_id, title, last_check_in, check_in_interval, grace_period_days, grace_period_warning_sent
    FROM secrets
    WHERE is_revealed = false
  LOOP
    -- Check if secret is overdue (past check-in time)
    IF v_secret.last_check_in + v_secret.check_in_interval::interval < now() THEN

      -- Check if in grace period
      v_in_grace_period := is_in_grace_period(v_secret.id);
      v_grace_expired := has_grace_period_expired(v_secret.id);

      IF v_in_grace_period AND NOT v_secret.grace_period_warning_sent THEN
        -- Send grace period warning email
        INSERT INTO notifications (
          user_id,
          notification_type,
          recipient_email,
          subject,
          body_text,
          scheduled_for,
          metadata
        )
        SELECT
          v_secret.user_id,
          'missed_check_in_warning'::notification_type,
          u.email,
          'URGENT: Missed Check-In - Grace Period Active',
          format(
            'You missed the check-in for your secret "%s". You have %s days remaining before automatic release. Please check in immediately to prevent release.',
            v_secret.title,
            v_secret.grace_period_days
          ),
          now(),
          jsonb_build_object('secret_id', v_secret.id, 'grace_period_days', v_secret.grace_period_days)
        FROM auth.users u
        WHERE u.id = v_secret.user_id;

        -- Mark warning as sent
        UPDATE secrets SET grace_period_warning_sent = true WHERE id = v_secret.id;

      ELSIF v_grace_expired THEN
        -- Grace period has expired, trigger automatic release
        INSERT INTO notifications (
          user_id,
          notification_type,
          recipient_email,
          subject,
          body_text,
          scheduled_for,
          metadata
        )
        SELECT
          v_secret.user_id,
          'emergency_release'::notification_type,
          u.email,
          'CRITICAL: Secret Released Due to Missed Check-In',
          format(
            'Your secret "%s" has been automatically released because you did not check in within the grace period. All assigned shares have been sent to your contacts.',
            v_secret.title
          ),
          now(),
          jsonb_build_object('secret_id', v_secret.id, 'release_reason', 'grace_period_expired')
        FROM auth.users u
        WHERE u.id = v_secret.user_id;

        -- Mark secret as revealed
        UPDATE secrets SET is_revealed = true WHERE id = v_secret.id;

        -- Trigger release to contacts (send shares)
        PERFORM trigger_emergency_release(v_secret.id);
      END IF;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION is_in_grace_period(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION has_grace_period_expired(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION check_missed_check_ins_and_alert() TO service_role;
