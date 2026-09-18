-- Assertions for migration 015 (server-side entitlements).
DO $$
DECLARE owner uuid := '11111111-1111-1111-1111-111111111111';
        attacker uuid := '22222222-2222-2222-2222-222222222222';
        admin uuid := '33333333-3333-3333-3333-333333333333';
        n int;
BEGIN
  IF test_as(attacker, 'attacker@example.com', 'authenticated', $q$INSERT INTO subscriptions (user_id, plan_type, status) VALUES ('22222222-2222-2222-2222-222222222222', 'unlimited', 'active')$q$) THEN RAISE EXCEPTION 'self-granted subscription'; END IF;
  IF test_as(attacker, 'attacker@example.com', 'authenticated', $q$INSERT INTO payment_history (user_id, transaction_id, amount, status, plan_type) VALUES ('22222222-2222-2222-2222-222222222222', 'fake', 0, 'completed', 'unlimited')$q$) THEN RAISE EXCEPTION 'self-written payment history'; END IF;
  -- The service role (server) can, and the plan resolver reflects it
  INSERT INTO subscriptions (user_id, plan_type, status, expires_at) VALUES (attacker, 'lite', 'active', NULL);
  IF plan_for_user(attacker) <> 'lite' THEN RAISE EXCEPTION 'plan_for_user should report lite'; END IF;
  -- RLS silently filters rows, so check the effect rather than the statement
  PERFORM test_as(attacker, 'attacker@example.com', 'authenticated', $q$UPDATE subscriptions SET plan_type = 'unlimited'$q$);
  IF plan_for_user(attacker) <> 'lite' THEN RAISE EXCEPTION 'client upgraded its own subscription'; END IF;
  RAISE NOTICE '015 assertions passed';
END $$;
