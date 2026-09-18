-- Migration 019: Rate-limit share delivery email
-- Date: 2026-09-18
--
-- Contacts are user-supplied email addresses, so share delivery is an outbound-mail
-- feature that could be abused to spam third parties. A user may queue at most 50
-- share delivery emails per rolling 24 hours (the largest plan allows 200 contacts, so
-- legitimate use stays well below this across a day). Cron-driven alerts are unaffected.
-- Idempotent.

CREATE OR REPLACE FUNCTION assert_share_delivery_quota()
RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_sent integer;
BEGIN
  SELECT count(*) INTO v_sent
  FROM notifications
  WHERE user_id = auth.uid()
    AND notification_type = 'share_delivered'
    AND created_at > now() - interval '24 hours';
  IF v_sent >= 50 THEN
    RAISE EXCEPTION 'Share delivery limit reached (50 per 24 hours). Try again later.' USING ERRCODE = '54000';
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION assert_share_delivery_quota() FROM PUBLIC, anon, authenticated;

-- Re-create send_share_to_contact with the quota check (body otherwise identical to 014).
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
  PERFORM assert_share_delivery_quota();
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
GRANT EXECUTE ON FUNCTION send_share_to_contact(uuid, uuid, integer, text) TO authenticated, service_role;
