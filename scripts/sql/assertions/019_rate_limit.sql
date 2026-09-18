-- Assertions for migration 019 (share delivery rate limit).
DO $$
DECLARE owner uuid := '11111111-1111-1111-1111-111111111111';
        n int;
BEGIN
  -- Simulate 50 deliveries in the last 24h, then the next one must be refused.
  INSERT INTO notifications (user_id, notification_type, recipient_email, subject, body_text)
    SELECT owner, 'share_delivered', 'x@example.com', 's', 'b' FROM generate_series(1, 50);
  INSERT INTO secrets (id, user_id, description, total_shares, threshold, verification_hash, check_in_interval, allow_server_custody)
    VALUES ('aaaaaaaa-0000-0000-0000-000000000009', owner, 'quota', 3, 2, 'h', 30, true);
  IF test_as(owner, 'owner@example.com', 'authenticated',
    $q$SELECT send_share_to_contact('aaaaaaaa-0000-0000-0000-000000000009', 'cccccccc-0000-0000-0000-000000000001', 1, '{"share":"q"}')$q$)
    THEN RAISE EXCEPTION 'share delivery quota not enforced'; END IF;
  DELETE FROM notifications WHERE user_id = owner AND recipient_email = 'x@example.com';
  IF NOT test_as(owner, 'owner@example.com', 'authenticated',
    $q$SELECT send_share_to_contact('aaaaaaaa-0000-0000-0000-000000000009', 'cccccccc-0000-0000-0000-000000000001', 1, '{"share":"q"}')$q$)
    THEN RAISE EXCEPTION 'delivery should work under the quota'; END IF;
  SELECT count(*) INTO n FROM notifications WHERE secret_id = 'aaaaaaaa-0000-0000-0000-000000000009';
  IF n <> 1 THEN RAISE EXCEPTION 'expected one delivery, got %', n; END IF;
  RAISE NOTICE '019 assertions passed';
END $$;
