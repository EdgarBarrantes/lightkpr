-- Assertions for migration 014 (authorization, integrity, grace period).
DO $$
DECLARE owner uuid := '11111111-1111-1111-1111-111111111111';
        attacker uuid := '22222222-2222-2222-2222-222222222222';
        admin uuid := '33333333-3333-3333-3333-333333333333';
        n int;
BEGIN
  -- Owner creates a beacon with an integer day interval and two contacts
  PERFORM test_as(owner, 'owner@example.com', 'authenticated',
    $q$INSERT INTO secrets (id, user_id, description, total_shares, threshold, verification_hash, check_in_interval, grace_period_days)
       VALUES ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'demo', 3, 2, 'hash', 30, 7)$q$);
  SELECT check_in_interval INTO n FROM secrets WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001';
  IF n <> 30 THEN RAISE EXCEPTION 'check_in_interval should be 30 days, got %', n; END IF;
  PERFORM test_as(owner, 'owner@example.com', 'authenticated',
    $q$INSERT INTO contacts (id, user_id, full_name, email) VALUES
      ('cccccccc-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Alice', 'alice@example.com'),
      ('cccccccc-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Bob', 'bob@example.com')$q$);
  IF NOT test_as(owner, 'owner@example.com', 'authenticated',
    $q$SELECT send_share_to_contact('aaaaaaaa-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 1, '{"share":"one"}')$q$)
    THEN RAISE EXCEPTION 'owner should be able to store a share'; END IF;

  -- Owner cannot transfer a beacon to another account
  IF test_as(owner, 'owner@example.com', 'authenticated',
    $q$UPDATE secrets SET user_id = '22222222-2222-2222-2222-222222222222' WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001'$q$)
    THEN RAISE EXCEPTION 'secrets UPDATE must enforce WITH CHECK'; END IF;

  -- Anonymous callers cannot execute privileged functions
  IF test_as(NULL, NULL, 'anon', $q$SELECT count(*) FROM search_users('', 10, 0)$q$) THEN RAISE EXCEPTION 'anon must not call search_users'; END IF;
  IF test_as(NULL, NULL, 'anon', $q$SELECT get_admin_dashboard_stats()$q$) THEN RAISE EXCEPTION 'anon must not call get_admin_dashboard_stats'; END IF;
  IF test_as(NULL, NULL, 'anon', $q$SELECT check_in_secret('aaaaaaaa-0000-0000-0000-000000000001')$q$) THEN RAISE EXCEPTION 'anon must not call check_in_secret'; END IF;

  -- Another user cannot act on the owner's data
  IF test_as(attacker, 'attacker@example.com', 'authenticated', $q$SELECT count(*) FROM search_users('', 10, 0)$q$) THEN RAISE EXCEPTION 'non-admin must not search users'; END IF;
  IF test_as(attacker, 'attacker@example.com', 'authenticated', $q$SELECT get_contact_count('11111111-1111-1111-1111-111111111111')$q$) THEN RAISE EXCEPTION 'cross-user get_contact_count'; END IF;
  IF test_as(attacker, 'attacker@example.com', 'authenticated', $q$SELECT send_share_to_contact('aaaaaaaa-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 1, 'x')$q$) THEN RAISE EXCEPTION 'cross-user send_share_to_contact'; END IF;
  IF test_as(attacker, 'attacker@example.com', 'authenticated', $q$SELECT trigger_emergency_release('aaaaaaaa-0000-0000-0000-000000000001')$q$) THEN RAISE EXCEPTION 'cross-user emergency release'; END IF;
  IF test_as(attacker, 'attacker@example.com', 'authenticated', $q$INSERT INTO notifications (user_id, notification_type, recipient_email, subject, body_text) VALUES ('22222222-2222-2222-2222-222222222222', 'welcome_email', 'victim@example.com', 's', 'b')$q$) THEN RAISE EXCEPTION 'mail to arbitrary recipient'; END IF;
  IF NOT test_as(attacker, 'attacker@example.com', 'authenticated', $q$INSERT INTO notifications (user_id, notification_type, recipient_email, subject, body_text) VALUES ('22222222-2222-2222-2222-222222222222', 'welcome_email', 'attacker@example.com', 's', 'b')$q$) THEN RAISE EXCEPTION 'users must be able to queue mail to themselves'; END IF;
  IF test_as(attacker, 'attacker@example.com', 'authenticated', $q$INSERT INTO audit_logs (action, entity_type) VALUES ('forged', 'x')$q$) THEN RAISE EXCEPTION 'forged audit log'; END IF;
  IF test_as(attacker, 'attacker@example.com', 'authenticated', $q$SELECT log_admin_action('x', 'y')$q$) THEN RAISE EXCEPTION 'non-admin log_admin_action'; END IF;
  PERFORM test_as(attacker, 'attacker@example.com', 'authenticated', $q$UPDATE notifications SET status = 'failed'$q$);
  SELECT count(*) INTO n FROM notifications WHERE status = 'failed' AND user_id IS DISTINCT FROM attacker;
  IF n <> 0 THEN RAISE EXCEPTION 'attacker tampered with % notifications', n; END IF;

  -- Admin functions work for admins, hide password hashes, and admin_users no longer recurses
  IF NOT test_as(admin, 'admin@example.com', 'authenticated', $q$SELECT count(*) FROM search_users('', 10, 0)$q$) THEN RAISE EXCEPTION 'admin search_users failed'; END IF;
  IF NOT test_as(admin, 'admin@example.com', 'authenticated', $q$SELECT count(*) FROM admin_users$q$) THEN RAISE EXCEPTION 'admin cannot list admin_users'; END IF;
  PERFORM set_config('request.jwt.claim.sub', admin::text, true);
  IF (get_user_admin_details(owner) -> 'user') ? 'encrypted_password' THEN RAISE EXCEPTION 'password hash exposed'; END IF;
  PERFORM set_config('request.jwt.claim.sub', '', true);

  -- Grace period flow (runs as the migration owner, like pg_cron)
  UPDATE secrets SET last_check_in = now() - interval '31 days' WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001';
  IF check_missed_check_ins_and_alert() <> 1 THEN RAISE EXCEPTION 'expected one warning action'; END IF;
  IF check_missed_check_ins_and_alert() <> 0 THEN RAISE EXCEPTION 'warning must be sent once'; END IF;
  SELECT count(*) INTO n FROM notifications WHERE secret_id = 'aaaaaaaa-0000-0000-0000-000000000001' AND notification_type = 'missed_check_in_alert';
  IF n <> 2 THEN RAISE EXCEPTION 'both contacts should be alerted, got %', n; END IF;
  UPDATE secrets SET last_check_in = now() - interval '40 days' WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001';
  IF check_missed_check_ins_and_alert() <> 1 THEN RAISE EXCEPTION 'expected release action'; END IF;
  IF NOT (SELECT is_revealed FROM secrets WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001') THEN RAISE EXCEPTION 'beacon should be released'; END IF;
  SELECT count(*) INTO n FROM notifications WHERE secret_id = 'aaaaaaaa-0000-0000-0000-000000000001' AND notification_type = 'emergency_release' AND contact_id IS NOT NULL;
  IF n <> 1 THEN RAISE EXCEPTION 'the stored share should be released once, got %', n; END IF;
  IF check_missed_check_ins_and_alert() <> 0 THEN RAISE EXCEPTION 'released beacons must not be processed again'; END IF;

  -- Reminders 24h before the deadline, exactly once
  INSERT INTO secrets (id, user_id, description, total_shares, threshold, verification_hash, check_in_interval)
    VALUES ('aaaaaaaa-0000-0000-0000-000000000002', owner, 'soon', 3, 2, 'h', 10);
  UPDATE secrets SET last_check_in = now() - interval '9 days 6 hours' WHERE id = 'aaaaaaaa-0000-0000-0000-000000000002';
  IF check_secrets_needing_reminders() <> 1 THEN RAISE EXCEPTION 'expected one reminder'; END IF;
  IF check_secrets_needing_reminders() <> 0 THEN RAISE EXCEPTION 'reminder must be sent once'; END IF;

  RAISE NOTICE '014 assertions passed';
END $$;
