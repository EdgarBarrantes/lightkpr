-- Migration 014: Database authorization and integrity hardening
-- Date: 2026-09-18
--
-- This migration consolidates the fixes required before LightKPR can be operated in
-- production. It is idempotent: every statement can be re-run safely.
--
-- Summary
--   1. secrets.check_in_interval becomes an integer number of days. The application
--      always wrote a bare number, which Postgres parsed as *seconds*, so a "30 day"
--      beacon expired after 30 seconds.
--   2. Grace-period, reminder and emergency-release logic is re-implemented against the
--      real schema (migrations 008/012 referenced columns that never existed).
--   3. Every SECURITY DEFINER function now checks the caller. Admin-only functions
--      require an active admin_users row. Cron/back-office functions are only executable
--      by service_role. anon can execute nothing.
--   4. Row Level Security: permissive "system" policies on notifications,
--      notification_logs and audit_logs are removed; the recursive admin_users
--      policies are replaced.
--   5. Supabase Storage bucket + object policies for user file uploads.
--   6. pg_cron jobs for reminders and missed check-ins (when pg_cron is installed).
--
-- Follow-up migrations: 015 (server-side entitlements), 016 (share custody cap and key
-- hashing), 017 (native MFA).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Schema fixes
-- ---------------------------------------------------------------------------

-- check_in_interval: interval -> integer days.
-- Rows written by the old client hold N *seconds* where N days was intended, so values
-- below one day are re-interpreted as days.
DO $$
BEGIN
  IF (SELECT data_type FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'secrets' AND column_name = 'check_in_interval') = 'interval' THEN
    ALTER TABLE secrets ALTER COLUMN check_in_interval DROP DEFAULT;
    ALTER TABLE secrets ALTER COLUMN check_in_interval TYPE integer USING (
      CASE
        WHEN check_in_interval < interval '1 day'
          THEN GREATEST(1, round(extract(epoch FROM check_in_interval))::integer)
        ELSE GREATEST(1, round(extract(epoch FROM check_in_interval) / 86400)::integer)
      END
    );
  END IF;
END $$;

ALTER TABLE secrets ALTER COLUMN check_in_interval SET DEFAULT 30;
ALTER TABLE secrets DROP CONSTRAINT IF EXISTS secrets_check_in_interval_range;
ALTER TABLE secrets ADD CONSTRAINT secrets_check_in_interval_range CHECK (check_in_interval BETWEEN 1 AND 3650);
COMMENT ON COLUMN secrets.check_in_interval IS 'Check-in interval in days';

ALTER TABLE secrets ADD COLUMN IF NOT EXISTS storage_types text[] DEFAULT '{}';
ALTER TABLE secrets ADD COLUMN IF NOT EXISTS has_files boolean DEFAULT false;
ALTER TABLE secrets ADD COLUMN IF NOT EXISTS grace_period_days integer DEFAULT 7;
ALTER TABLE secrets DROP CONSTRAINT IF EXISTS secrets_grace_period_days_check;
ALTER TABLE secrets ADD CONSTRAINT secrets_grace_period_days_check CHECK (grace_period_days >= 0 AND grace_period_days <= 365);
ALTER TABLE secrets ADD COLUMN IF NOT EXISTS grace_period_warning_sent boolean DEFAULT false;
ALTER TABLE secrets ADD COLUMN IF NOT EXISTS revealed_at timestamp with time zone;
ALTER TABLE secrets ADD COLUMN IF NOT EXISTS release_reason text;
ALTER TABLE secrets ADD COLUMN IF NOT EXISTS encryption_algorithm text NOT NULL DEFAULT 'AES-GCM';
ALTER TABLE secrets DROP CONSTRAINT IF EXISTS secrets_encryption_algorithm_check;
ALTER TABLE secrets ADD CONSTRAINT secrets_encryption_algorithm_check CHECK (encryption_algorithm IN ('AES-GCM', 'ML-KEM-768', 'ML-KEM-1024'));
UPDATE secrets SET grace_period_days = 7 WHERE grace_period_days IS NULL;

-- notifications: metadata column used by the grace-period logic
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;
ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'grace_period_warning';

-- secret_shares: columns referenced by migration 006 / the client
ALTER TABLE secret_shares ADD COLUMN IF NOT EXISTS is_delivered boolean DEFAULT false;
ALTER TABLE secret_shares ADD COLUMN IF NOT EXISTS delivery_method text;
ALTER TABLE secret_shares ADD COLUMN IF NOT EXISTS email_sent_at timestamp with time zone;
ALTER TABLE secret_shares ADD COLUMN IF NOT EXISTS email_opened_at timestamp with time zone;
ALTER TABLE secret_shares ADD COLUMN IF NOT EXISTS downloaded_at timestamp with time zone;
ALTER TABLE secret_shares ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE secret_shares ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now();
DROP TRIGGER IF EXISTS update_secret_shares_updated_at ON secret_shares;
CREATE TRIGGER update_secret_shares_updated_at
  BEFORE UPDATE ON secret_shares
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Owner-visible event log for beacons (check-ins, releases, share deliveries)
CREATE TABLE IF NOT EXISTS secret_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  secret_id uuid REFERENCES secrets(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  event_type text NOT NULL,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_secret_events_user_id ON secret_events(user_id);
CREATE INDEX IF NOT EXISTS idx_secret_events_secret_id ON secret_events(secret_id);
ALTER TABLE secret_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own beacon events" ON secret_events;
CREATE POLICY "Users can view their own beacon events"
  ON secret_events FOR SELECT USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 2. Remove unsafe helpers
-- ---------------------------------------------------------------------------
-- Marked notifications as "sent" without sending anything.
DROP FUNCTION IF EXISTS process_pending_notifications();
-- Revealed secrets immediately at the deadline, ignoring the grace period.
DROP FUNCTION IF EXISTS check_expired_secrets();

-- ---------------------------------------------------------------------------
-- 3. Authorization helpers
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS is_admin(uuid);
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true AND role = 'super_admin'
  );
$$;

DROP FUNCTION IF EXISTS get_admin_role(uuid);
CREATE OR REPLACE FUNCTION get_admin_role()
RETURNS admin_role
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT role FROM admin_users WHERE user_id = auth.uid() AND is_active = true LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION require_admin()
RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Administrator privileges required' USING ERRCODE = '42501';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION owns_secret(p_secret_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM secrets WHERE id = p_secret_id AND user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION require_self_or_admin(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND NOT is_admin() THEN
    RAISE EXCEPTION 'Not authorized for this user' USING ERRCODE = '42501';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION site_url()
RETURNS text
LANGUAGE sql STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('app.settings.site_url', true), ''), 'https://lightkpr.com');
$$;

-- ---------------------------------------------------------------------------
-- 4. Row Level Security
-- ---------------------------------------------------------------------------

-- secrets: owners must not be able to hand a row to another user
DROP POLICY IF EXISTS "Users can update their own secrets" ON secrets;
CREATE POLICY "Users can update their own secrets"
  ON secrets FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- notifications: no more "anyone can insert/update anything"
DROP POLICY IF EXISTS "System can insert notifications" ON notifications;
DROP POLICY IF EXISTS "System can update notifications" ON notifications;
DROP POLICY IF EXISTS "Users can queue email to themselves" ON notifications;
CREATE POLICY "Users can queue email to themselves"
  ON notifications FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND recipient_email = (auth.jwt() ->> 'email')
    AND secret_id IS NULL
    AND contact_id IS NULL
  );
DROP POLICY IF EXISTS "Users can cancel their own pending notifications" ON notifications;
CREATE POLICY "Users can cancel their own pending notifications"
  ON notifications FOR UPDATE
  USING (auth.uid() = user_id AND status = 'pending')
  WITH CHECK (auth.uid() = user_id AND status IN ('pending', 'failed'));

DROP POLICY IF EXISTS "System can insert notification logs" ON notification_logs;
DROP POLICY IF EXISTS "System can insert audit logs" ON audit_logs;

-- admin_users: the previous policies queried admin_users from inside admin_users
-- policies, which Postgres rejects with "infinite recursion".
DROP POLICY IF EXISTS "Admins can view admin users" ON admin_users;
DROP POLICY IF EXISTS "Super admins can manage admin users" ON admin_users;
CREATE POLICY "Admins can view admin users"
  ON admin_users FOR SELECT USING (is_admin());
CREATE POLICY "Super admins can manage admin users"
  ON admin_users FOR ALL USING (is_super_admin()) WITH CHECK (is_super_admin());

DROP POLICY IF EXISTS "Admins can view audit logs" ON audit_logs;
CREATE POLICY "Admins can view audit logs"
  ON audit_logs FOR SELECT USING (is_admin());

-- ---------------------------------------------------------------------------
-- 5. Check-in, reminders, grace period and release
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION check_in_secret(p_secret_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT owns_secret(p_secret_id) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;
  UPDATE secrets
  SET last_check_in = now(), grace_period_warning_sent = false
  WHERE id = p_secret_id AND is_revealed = false;
  INSERT INTO secret_events (secret_id, user_id, event_type) VALUES (p_secret_id, auth.uid(), 'check_in');
END;
$$;

-- Legacy: check in on every beacon of the caller
CREATE OR REPLACE FUNCTION check_in(user_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE secrets
  SET last_check_in = now(), grace_period_warning_sent = false
  WHERE secrets.user_id = auth.uid() AND is_revealed = false;
END;
$$;

CREATE OR REPLACE FUNCTION is_in_grace_period(p_secret_id uuid)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_secret secrets%ROWTYPE;
  v_deadline timestamp with time zone;
BEGIN
  SELECT * INTO v_secret FROM secrets WHERE id = p_secret_id;
  IF NOT FOUND OR v_secret.last_check_in IS NULL THEN
    RETURN false;
  END IF;
  IF v_secret.user_id IS DISTINCT FROM auth.uid() AND NOT is_admin() AND auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;
  v_deadline := v_secret.last_check_in + make_interval(days => v_secret.check_in_interval);
  RETURN now() > v_deadline
     AND now() < v_deadline + make_interval(days => COALESCE(v_secret.grace_period_days, 0));
END;
$$;

CREATE OR REPLACE FUNCTION has_grace_period_expired(p_secret_id uuid)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_secret secrets%ROWTYPE;
BEGIN
  SELECT * INTO v_secret FROM secrets WHERE id = p_secret_id;
  IF NOT FOUND OR v_secret.last_check_in IS NULL THEN
    RETURN false;
  END IF;
  IF v_secret.user_id IS DISTINCT FROM auth.uid() AND NOT is_admin() AND auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;
  RETURN now() > v_secret.last_check_in
                 + make_interval(days => v_secret.check_in_interval)
                 + make_interval(days => COALESCE(v_secret.grace_period_days, 0));
END;
$$;

-- Queue a reminder to the owner (service-role / cron only)
CREATE OR REPLACE FUNCTION create_check_in_reminder(p_secret_id uuid, p_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_notification_id uuid;
  v_user_email text;
  v_description text;
BEGIN
  SELECT email INTO v_user_email FROM auth.users WHERE id = p_user_id;
  SELECT description INTO v_description FROM secrets WHERE id = p_secret_id;
  IF v_user_email IS NULL THEN
    RETURN NULL;
  END IF;
  INSERT INTO notifications (user_id, secret_id, notification_type, recipient_email, subject, body_text, status)
  VALUES (
    p_user_id, p_secret_id, 'check_in_reminder', v_user_email,
    'LightKPR: Time for your check-in',
    'Hi there,' || E'\n\n' ||
    'This is a reminder to check in for your beacon: ' || COALESCE(v_description, '(no description)') || E'\n\n' ||
    'Check in here: ' || site_url() || '/beacons' || E'\n\n' ||
    'If you do not check in before the deadline (plus your grace period), your trusted contacts will be notified.' || E'\n\n' ||
    'The LightKPR Team',
    'pending'
  ) RETURNING id INTO v_notification_id;
  RETURN v_notification_id;
END;
$$;

-- Alert a contact that the owner missed a check-in (service-role / cron only)
CREATE OR REPLACE FUNCTION create_missed_check_in_alert(p_secret_id uuid, p_contact_id uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_notification_id uuid;
  v_contact contacts%ROWTYPE;
  v_secret secrets%ROWTYPE;
  v_user_email text;
BEGIN
  SELECT * INTO v_contact FROM contacts WHERE id = p_contact_id;
  SELECT * INTO v_secret FROM secrets WHERE id = p_secret_id;
  SELECT email INTO v_user_email FROM auth.users WHERE id = v_secret.user_id;
  IF v_contact.id IS NULL OR v_secret.id IS NULL THEN
    RETURN NULL;
  END IF;
  INSERT INTO notifications (user_id, secret_id, contact_id, notification_type, recipient_email, recipient_name, subject, body_text, status)
  VALUES (
    v_secret.user_id, p_secret_id, p_contact_id, 'missed_check_in_alert', v_contact.email, v_contact.full_name,
    'LightKPR: Missed check-in alert',
    'Dear ' || v_contact.full_name || ',' || E'\n\n' ||
    'This is an automated alert from LightKPR.' || E'\n\n' ||
    COALESCE(v_user_email, 'A LightKPR user') || ' has missed their scheduled check-in for: ' || COALESCE(v_secret.description, '(no description)') || E'\n\n' ||
    'You are listed as a trusted contact. Please reach out to confirm their well-being. ' ||
    'If they do not check in within their grace period, you may receive a beacon share by email.' || E'\n\n' ||
    'The LightKPR System',
    'pending'
  ) RETURNING id INTO v_notification_id;
  RETURN v_notification_id;
END;
$$;

-- Deliver one stored share to a contact as part of a release (internal)
CREATE OR REPLACE FUNCTION create_emergency_release_notification(p_secret_id uuid, p_contact_id uuid, p_share_data text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_notification_id uuid;
  v_contact contacts%ROWTYPE;
  v_secret secrets%ROWTYPE;
BEGIN
  SELECT * INTO v_contact FROM contacts WHERE id = p_contact_id;
  SELECT * INTO v_secret FROM secrets WHERE id = p_secret_id;
  IF v_contact.id IS NULL OR v_secret.id IS NULL THEN
    RETURN NULL;
  END IF;
  INSERT INTO notifications (user_id, secret_id, contact_id, notification_type, recipient_email, recipient_name, subject, body_text, metadata, status)
  VALUES (
    v_secret.user_id, p_secret_id, p_contact_id, 'emergency_release', v_contact.email, v_contact.full_name,
    'LightKPR: URGENT - a beacon share has been released to you',
    'Dear ' || v_contact.full_name || ',' || E'\n\n' ||
    'A beacon share has been released to you for: ' || COALESCE(v_secret.description, '(no description)') || E'\n\n' ||
    'Combine it with ' || (v_secret.threshold - 1) || ' other share(s) at ' || site_url() || '/restore to restore the beacon. ' ||
    'Keep this email private; anyone holding enough shares can read the beacon.' || E'\n\n' ||
    'Your share:' || E'\n' || p_share_data || E'\n\n' ||
    'The LightKPR System',
    jsonb_build_object('threshold', v_secret.threshold, 'total_shares', v_secret.total_shares),
    'pending'
  ) RETURNING id INTO v_notification_id;
  RETURN v_notification_id;
END;
$$;

-- Internal: mark a beacon revealed and email every stored share to its contact
CREATE OR REPLACE FUNCTION release_secret_to_contacts(p_secret_id uuid, p_reason text)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_secret secrets%ROWTYPE;
  v_share record;
  v_count integer := 0;
BEGIN
  SELECT * INTO v_secret FROM secrets WHERE id = p_secret_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Secret not found';
  END IF;
  IF v_secret.is_revealed THEN
    RAISE EXCEPTION 'Secret has already been released';
  END IF;

  UPDATE secrets
  SET is_revealed = true, revealed_at = now(), release_reason = p_reason
  WHERE id = p_secret_id;

  FOR v_share IN
    SELECT ss.id, ss.contact_id, ss.share_number, ss.share_data
    FROM secret_shares ss
    WHERE ss.secret_id = p_secret_id AND ss.share_data IS NOT NULL
    ORDER BY ss.share_number
  LOOP
    PERFORM create_emergency_release_notification(p_secret_id, v_share.contact_id, v_share.share_data);
    UPDATE secret_shares SET is_delivered = true, delivery_method = 'email', email_sent_at = now() WHERE id = v_share.id;
    v_count := v_count + 1;
  END LOOP;

  INSERT INTO secret_events (secret_id, user_id, event_type, details)
  VALUES (p_secret_id, v_secret.user_id, 'released',
          jsonb_build_object('reason', p_reason, 'shares_sent', v_count, 'triggered_by', auth.uid()));

  RETURN v_count;
END;
$$;

-- Owner-triggered emergency release
CREATE OR REPLACE FUNCTION trigger_emergency_release(p_secret_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  IF NOT owns_secret(p_secret_id) THEN
    RAISE EXCEPTION 'Unauthorized: you do not own this beacon' USING ERRCODE = '42501';
  END IF;
  v_count := release_secret_to_contacts(p_secret_id, 'owner_triggered');
  RETURN jsonb_build_object(
    'success', true,
    'secret_id', p_secret_id,
    'contacts_notified', v_count,
    'released_at', now(),
    'message', format('Emergency release triggered. %s share(s) queued for delivery.', v_count)
  );
END;
$$;

-- Cron: reminders 24h before the deadline (service-role only)
CREATE OR REPLACE FUNCTION check_secrets_needing_reminders()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_count integer := 0;
  v_secret record;
BEGIN
  FOR v_secret IN
    SELECT s.id, s.user_id
    FROM secrets s
    WHERE s.is_revealed = false
      AND s.last_check_in + make_interval(days => s.check_in_interval) - interval '1 day' <= now()
      AND s.last_check_in + make_interval(days => s.check_in_interval) > now()
      AND NOT EXISTS (
        SELECT 1 FROM notifications n
        WHERE n.secret_id = s.id
          AND n.notification_type = 'check_in_reminder'
          AND n.created_at > s.last_check_in
      )
  LOOP
    PERFORM create_check_in_reminder(v_secret.id, v_secret.user_id);
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- Cron: missed check-ins -> warn owner + contacts once, release after the grace period
DROP FUNCTION IF EXISTS check_missed_check_ins_and_alert();
CREATE OR REPLACE FUNCTION check_missed_check_ins_and_alert()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_secret record;
  v_contact record;
  v_deadline timestamp with time zone;
  v_release_at timestamp with time zone;
  v_user_email text;
  v_actions integer := 0;
BEGIN
  FOR v_secret IN
    SELECT * FROM secrets WHERE is_revealed = false AND last_check_in IS NOT NULL
  LOOP
    v_deadline := v_secret.last_check_in + make_interval(days => v_secret.check_in_interval);
    v_release_at := v_deadline + make_interval(days => COALESCE(v_secret.grace_period_days, 0));

    IF now() <= v_deadline THEN
      CONTINUE;
    END IF;

    IF now() >= v_release_at THEN
      PERFORM release_secret_to_contacts(v_secret.id, 'grace_period_expired');
      SELECT email INTO v_user_email FROM auth.users WHERE id = v_secret.user_id;
      IF v_user_email IS NOT NULL THEN
        INSERT INTO notifications (user_id, secret_id, notification_type, recipient_email, subject, body_text, metadata)
        VALUES (
          v_secret.user_id, v_secret.id, 'emergency_release', v_user_email,
          'LightKPR: your beacon was released',
          'Your beacon "' || COALESCE(v_secret.description, '') || '" was released to its assigned contacts because no check-in was recorded within the grace period.',
          jsonb_build_object('secret_id', v_secret.id, 'release_reason', 'grace_period_expired')
        );
      END IF;
      v_actions := v_actions + 1;
      CONTINUE;
    END IF;

    -- Past the deadline but inside the grace period: warn once.
    IF NOT COALESCE(v_secret.grace_period_warning_sent, false) THEN
      SELECT email INTO v_user_email FROM auth.users WHERE id = v_secret.user_id;
      IF v_user_email IS NOT NULL THEN
        INSERT INTO notifications (user_id, secret_id, notification_type, recipient_email, subject, body_text, metadata)
        VALUES (
          v_secret.user_id, v_secret.id, 'grace_period_warning', v_user_email,
          'URGENT: missed check-in - grace period active',
          'You missed the check-in for your beacon "' || COALESCE(v_secret.description, '') || '". ' ||
          'It will be released to your contacts on ' || to_char(v_release_at, 'YYYY-MM-DD HH24:MI TZ') ||
          ' unless you check in first: ' || site_url() || '/beacons',
          jsonb_build_object('secret_id', v_secret.id, 'release_at', v_release_at)
        );
      END IF;
      FOR v_contact IN
        SELECT c.id FROM contacts c WHERE c.user_id = v_secret.user_id AND c.is_active = true
      LOOP
        PERFORM create_missed_check_in_alert(v_secret.id, v_contact.id);
      END LOOP;
      UPDATE secrets SET grace_period_warning_sent = true WHERE id = v_secret.id;
      INSERT INTO secret_events (secret_id, user_id, event_type, details)
      VALUES (v_secret.id, v_secret.user_id, 'missed_check_in', jsonb_build_object('release_at', v_release_at));
      v_actions := v_actions + 1;
    END IF;
  END LOOP;
  RETURN v_actions;
END;
$$;

-- ---------------------------------------------------------------------------
-- 6. Share assignment functions (owner-checked)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION mark_share_delivered(p_share_id uuid, p_delivery_method text DEFAULT 'email')
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE secret_shares ss
  SET is_delivered = true,
      delivery_method = p_delivery_method,
      email_sent_at = CASE WHEN p_delivery_method = 'email' THEN now() ELSE ss.email_sent_at END
  WHERE ss.id = p_share_id
    AND EXISTS (SELECT 1 FROM secrets s WHERE s.id = ss.secret_id AND s.user_id = auth.uid());
  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION get_secret_share_status(p_secret_id uuid)
RETURNS TABLE (total_shares integer, assigned_shares integer, delivered_shares integer, pending_shares integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT owns_secret(p_secret_id) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT
    s.total_shares,
    (SELECT count(*) FROM secret_shares WHERE secret_id = p_secret_id)::integer,
    (SELECT count(*) FROM secret_shares WHERE secret_id = p_secret_id AND is_delivered = true)::integer,
    (SELECT count(*) FROM secret_shares WHERE secret_id = p_secret_id AND is_delivered = false)::integer
  FROM secrets s WHERE s.id = p_secret_id;
END;
$$;

CREATE OR REPLACE FUNCTION get_available_share_numbers(p_secret_id uuid)
RETURNS integer[]
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_total integer;
BEGIN
  IF NOT owns_secret(p_secret_id) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;
  SELECT total_shares INTO v_total FROM secrets WHERE id = p_secret_id;
  RETURN ARRAY(
    SELECT n FROM generate_series(1, v_total) n
    WHERE n NOT IN (SELECT share_number FROM secret_shares WHERE secret_id = p_secret_id)
  );
END;
$$;

-- Store a share for a contact and queue the delivery email
CREATE OR REPLACE FUNCTION send_share_to_contact(p_secret_id uuid, p_contact_id uuid, p_share_number integer, p_share_data text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_notification_id uuid;
  v_contact contacts%ROWTYPE;
  v_secret secrets%ROWTYPE;
  v_user_email text;
  v_share_id uuid;
BEGIN
  SELECT * INTO v_secret FROM secrets WHERE id = p_secret_id;
  IF v_secret.id IS NULL OR v_secret.user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_contact FROM contacts WHERE id = p_contact_id AND user_id = auth.uid() AND is_active = true;
  IF v_contact.id IS NULL THEN
    RAISE EXCEPTION 'Contact not found' USING ERRCODE = '42501';
  END IF;
  IF p_share_number < 1 OR p_share_number > v_secret.total_shares THEN
    RAISE EXCEPTION 'Invalid share number';
  END IF;
  IF length(p_share_data) > 20000 THEN
    RAISE EXCEPTION 'Share data too large';
  END IF;
  SELECT email INTO v_user_email FROM auth.users WHERE id = auth.uid();

  INSERT INTO secret_shares (secret_id, contact_id, share_number, share_data, is_delivered, delivery_method)
  VALUES (p_secret_id, p_contact_id, p_share_number, p_share_data, false, 'email')
  ON CONFLICT (secret_id, contact_id) DO UPDATE
    SET share_number = EXCLUDED.share_number, share_data = EXCLUDED.share_data, updated_at = now()
  RETURNING id INTO v_share_id;

  INSERT INTO notifications (user_id, secret_id, contact_id, notification_type, recipient_email, recipient_name, subject, body_text, status)
  VALUES (
    auth.uid(), p_secret_id, p_contact_id, 'share_delivered', v_contact.email, v_contact.full_name,
    'LightKPR: you have been entrusted with a beacon share',
    'Dear ' || v_contact.full_name || ',' || E'\n\n' ||
    COALESCE(v_user_email, 'A LightKPR user') || ' has entrusted you with share #' || p_share_number || ' of ' || v_secret.total_shares ||
    ' for: ' || COALESCE(v_secret.description, '(no description)') || E'\n\n' ||
    'Keep this share private. ' || v_secret.threshold || ' shares are needed to restore the beacon at ' || site_url() || '/restore.' || E'\n\n' ||
    'Your share:' || E'\n' || p_share_data || E'\n\n' ||
    'The LightKPR System',
    'pending'
  ) RETURNING id INTO v_notification_id;

  INSERT INTO secret_events (secret_id, user_id, event_type, details)
  VALUES (p_secret_id, auth.uid(), 'share_assigned', jsonb_build_object('contact_id', p_contact_id, 'share_number', p_share_number));

  RETURN v_notification_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- 7. Plan / contact / storage helpers (self or admin only)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_contact_count(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_count integer;
BEGIN
  PERFORM require_self_or_admin(p_user_id);
  SELECT count(*) INTO v_count FROM contacts WHERE user_id = p_user_id AND is_active = true;
  RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION plan_for_user(p_user_id uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE((
    SELECT plan_type FROM subscriptions
    WHERE user_id = p_user_id AND status = 'active' AND (expires_at IS NULL OR expires_at > now())
    ORDER BY CASE plan_type WHEN 'unlimited' THEN 3 WHEN 'lite' THEN 2 ELSE 1 END DESC
    LIMIT 1
  ), 'free');
$$;

CREATE OR REPLACE FUNCTION check_contact_limit(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_max integer;
BEGIN
  PERFORM require_self_or_admin(p_user_id);
  v_max := CASE plan_for_user(p_user_id) WHEN 'unlimited' THEN 200 WHEN 'lite' THEN 20 ELSE 10 END;
  RETURN get_contact_count(p_user_id) < v_max;
END;
$$;

CREATE OR REPLACE FUNCTION get_active_subscription(p_user_id uuid)
RETURNS TABLE (plan_type text, status text, expires_at timestamp with time zone)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM require_self_or_admin(p_user_id);
  RETURN QUERY
  SELECT s.plan_type, s.status, s.expires_at
  FROM subscriptions s
  WHERE s.user_id = p_user_id AND s.status = 'active' AND (s.expires_at IS NULL OR s.expires_at > now())
  ORDER BY CASE s.plan_type WHEN 'unlimited' THEN 3 WHEN 'lite' THEN 2 ELSE 1 END DESC
  LIMIT 1;
END;
$$;

CREATE OR REPLACE FUNCTION is_premium_user(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM require_self_or_admin(p_user_id);
  RETURN plan_for_user(p_user_id) IN ('lite', 'unlimited');
END;
$$;

CREATE OR REPLACE FUNCTION update_storage_usage(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_total bigint; v_supabase bigint; v_r2 bigint; v_arweave bigint; v_enterprise bigint; v_files integer;
BEGIN
  IF auth.uid() IS NOT NULL THEN
    PERFORM require_self_or_admin(p_user_id);
  END IF;
  SELECT
    COALESCE(SUM(file_size), 0),
    COALESCE(SUM(CASE WHEN storage_type = 'supabase' THEN file_size ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN storage_type = 'r2' THEN file_size ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN storage_type = 'arweave' THEN file_size ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN storage_type = 'enterprise' THEN file_size ELSE 0 END), 0),
    COUNT(*)
  INTO v_total, v_supabase, v_r2, v_arweave, v_enterprise, v_files
  FROM (
    SELECT file_size, storage_type FROM secret_files WHERE user_id = p_user_id AND NOT is_deleted
    UNION ALL SELECT file_size, storage_type FROM contact_documents WHERE user_id = p_user_id AND NOT is_deleted
    UNION ALL SELECT file_size, storage_type FROM user_documents WHERE user_id = p_user_id AND NOT is_deleted
  ) f;
  INSERT INTO storage_usage (user_id, total_bytes, supabase_bytes, r2_bytes, arweave_bytes, enterprise_bytes, total_files, last_calculated_at, updated_at)
  VALUES (p_user_id, v_total, v_supabase, v_r2, v_arweave, v_enterprise, v_files, now(), now())
  ON CONFLICT (user_id) DO UPDATE SET
    total_bytes = EXCLUDED.total_bytes, supabase_bytes = EXCLUDED.supabase_bytes, r2_bytes = EXCLUDED.r2_bytes,
    arweave_bytes = EXCLUDED.arweave_bytes, enterprise_bytes = EXCLUDED.enterprise_bytes, total_files = EXCLUDED.total_files,
    last_calculated_at = now(), updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION increment_file_access(p_table_name text, p_file_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  CASE p_table_name
    WHEN 'secret_files' THEN
      UPDATE secret_files SET access_count = access_count + 1, last_accessed_at = now(), updated_at = now()
      WHERE id = p_file_id AND user_id = auth.uid();
    WHEN 'contact_documents' THEN
      UPDATE contact_documents SET access_count = access_count + 1, last_accessed_at = now(), updated_at = now()
      WHERE id = p_file_id AND user_id = auth.uid();
    WHEN 'user_documents' THEN
      UPDATE user_documents SET access_count = access_count + 1, last_accessed_at = now(), updated_at = now()
      WHERE id = p_file_id AND user_id = auth.uid();
    ELSE
      RAISE EXCEPTION 'Unknown table';
  END CASE;
END;
$$;

-- ---------------------------------------------------------------------------
-- 8. Admin functions (admin-only, no password hashes)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION log_admin_action(
  p_action text, p_entity_type text, p_entity_id uuid DEFAULT NULL,
  p_old_values jsonb DEFAULT NULL, p_new_values jsonb DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_admin_user_id uuid;
  v_log_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_user_id FROM admin_users WHERE user_id = auth.uid() AND is_active = true;
  INSERT INTO audit_logs (admin_user_id, action, entity_type, entity_id, old_values, new_values)
  VALUES (v_admin_user_id, p_action, p_entity_type, p_entity_id, p_old_values, p_new_values)
  RETURNING id INTO v_log_id;
  RETURN v_log_id;
END;
$$;

CREATE OR REPLACE FUNCTION get_admin_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_stats jsonb;
BEGIN
  PERFORM require_admin();
  SELECT jsonb_build_object(
    'total_users', (SELECT count(*) FROM auth.users),
    'active_users', (SELECT count(*) FROM auth.users WHERE last_sign_in_at > now() - interval '30 days'),
    'total_secrets', (SELECT count(*) FROM secrets),
    'active_secrets', (SELECT count(*) FROM secrets WHERE is_revealed = false),
    'total_contacts', (SELECT count(*) FROM contacts WHERE is_active = true),
    'total_notifications', (SELECT count(*) FROM notification_logs WHERE created_at > now() - interval '7 days'),
    'pending_notifications', (SELECT count(*) FROM notifications WHERE status = 'pending'),
    'total_payments', (SELECT COALESCE(sum(amount), 0) FROM payment_history WHERE status = 'completed'),
    'active_subscriptions', (SELECT count(*) FROM subscriptions WHERE status = 'active'),
    'premium_users', (SELECT count(DISTINCT user_id) FROM subscriptions WHERE status = 'active' AND plan_type IN ('lite', 'unlimited'))
  ) INTO v_stats;
  RETURN v_stats;
END;
$$;

CREATE OR REPLACE FUNCTION get_recent_user_activity(p_limit integer DEFAULT 50)
RETURNS TABLE (user_id uuid, user_email text, action text, created_at timestamp with time zone)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  SELECT u.id, u.email::text, 'signed_in'::text, u.last_sign_in_at
  FROM auth.users u
  WHERE u.last_sign_in_at IS NOT NULL
  ORDER BY u.last_sign_in_at DESC
  LIMIT LEAST(GREATEST(p_limit, 1), 500);
END;
$$;

CREATE OR REPLACE FUNCTION search_users(p_search_term text, p_limit integer DEFAULT 50, p_offset integer DEFAULT 0)
RETURNS TABLE (
  id uuid, email text, created_at timestamp with time zone, last_sign_in_at timestamp with time zone,
  total_secrets bigint, total_contacts bigint, subscription_plan text
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  SELECT
    u.id, u.email::text, u.created_at, u.last_sign_in_at,
    (SELECT count(*) FROM secrets s WHERE s.user_id = u.id),
    (SELECT count(*) FROM contacts c WHERE c.user_id = u.id AND c.is_active = true),
    plan_for_user(u.id)
  FROM auth.users u
  WHERE COALESCE(p_search_term, '') = ''
     OR u.email ILIKE '%' || p_search_term || '%'
     OR u.id::text = p_search_term
  ORDER BY u.created_at DESC
  LIMIT LEAST(GREATEST(p_limit, 1), 200)
  OFFSET GREATEST(p_offset, 0);
END;
$$;

CREATE OR REPLACE FUNCTION get_user_admin_details(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_details jsonb;
BEGIN
  PERFORM require_admin();
  SELECT jsonb_build_object(
    'user', (SELECT jsonb_build_object('id', u.id, 'email', u.email, 'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at)
             FROM auth.users u WHERE u.id = p_user_id),
    'secrets', (SELECT count(*) FROM secrets WHERE user_id = p_user_id),
    'contacts', (SELECT count(*) FROM contacts WHERE user_id = p_user_id AND is_active = true),
    'notifications_sent', (SELECT count(*) FROM notification_logs WHERE user_id = p_user_id),
    'subscription', (SELECT to_jsonb(s) FROM subscriptions s WHERE s.user_id = p_user_id AND s.status = 'active' ORDER BY s.created_at DESC LIMIT 1),
    'payment_history', (SELECT jsonb_agg(to_jsonb(ph) ORDER BY ph.created_at DESC) FROM payment_history ph WHERE ph.user_id = p_user_id),
    'recent_activity', (SELECT jsonb_agg(to_jsonb(nl) ORDER BY nl.created_at DESC) FROM (
                          SELECT * FROM notification_logs WHERE user_id = p_user_id ORDER BY created_at DESC LIMIT 10) nl)
  ) INTO v_details;
  RETURN v_details;
END;
$$;

-- ---------------------------------------------------------------------------
-- 9. Storage bucket and object policies (only where Supabase Storage exists)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit)
    VALUES ('lightkpr-files', 'lightkpr-files', false, 104857600)
    ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 104857600;

    EXECUTE 'DROP POLICY IF EXISTS "Users read own files" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "Users upload own files" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "Users delete own files" ON storage.objects';
    EXECUTE $p$CREATE POLICY "Users read own files" ON storage.objects FOR SELECT TO authenticated
      USING (bucket_id = 'lightkpr-files' AND (storage.foldername(name))[1] = auth.uid()::text)$p$;
    EXECUTE $p$CREATE POLICY "Users upload own files" ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'lightkpr-files' AND (storage.foldername(name))[1] = auth.uid()::text)$p$;
    EXECUTE $p$CREATE POLICY "Users delete own files" ON storage.objects FOR DELETE TO authenticated
      USING (bucket_id = 'lightkpr-files' AND (storage.foldername(name))[1] = auth.uid()::text)$p$;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 10. Function privileges
-- ---------------------------------------------------------------------------
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Functions the browser client may call
GRANT EXECUTE ON FUNCTION
  check_in(uuid), check_in_secret(uuid),
  is_admin(), is_super_admin(), get_admin_role(),
  get_admin_dashboard_stats(), get_recent_user_activity(integer), search_users(text, integer, integer),
  get_user_admin_details(uuid), log_admin_action(text, text, uuid, jsonb, jsonb),
  get_contact_count(uuid), check_contact_limit(uuid), plan_for_user(uuid),
  get_active_subscription(uuid), is_premium_user(uuid),
  get_secret_share_status(uuid), get_available_share_numbers(uuid), mark_share_delivered(uuid, text),
  send_share_to_contact(uuid, uuid, integer, text), trigger_emergency_release(uuid),
  is_in_grace_period(uuid), has_grace_period_expired(uuid),
  update_storage_usage(uuid), increment_file_access(text, uuid)
TO authenticated;

-- Trigger functions and column defaults run with the caller's privileges
GRANT EXECUTE ON FUNCTION update_updated_at_column(), trigger_update_storage_usage() TO anon, authenticated;
DO $$
BEGIN
  IF to_regprocedure('public.uuid_generate_v4()') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION public.uuid_generate_v4() TO anon, authenticated;
  END IF;
END $$;

-- New functions created later default to "not callable by anon/authenticated"
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 11. Scheduled jobs (pg_cron)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'check-expired-secrets') THEN
      PERFORM cron.unschedule('check-expired-secrets');
    END IF;
    PERFORM cron.schedule('lightkpr-check-in-reminders', '15 * * * *', 'SELECT check_secrets_needing_reminders();');
    PERFORM cron.schedule('lightkpr-missed-check-ins', '*/15 * * * *', 'SELECT check_missed_check_ins_and_alert();');
  END IF;
END $$;

COMMENT ON FUNCTION check_secrets_needing_reminders IS 'Cron (service role): queue check-in reminders 24h before the deadline';
COMMENT ON FUNCTION check_missed_check_ins_and_alert IS 'Cron (service role): warn on missed check-ins and release beacons after the grace period';
COMMENT ON FUNCTION release_secret_to_contacts IS 'Internal: marks a beacon revealed and emails each stored share to its contact';
