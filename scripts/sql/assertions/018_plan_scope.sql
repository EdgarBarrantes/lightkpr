-- Assertions for migration 018 (plan lookups scoped to the caller).
DO $$
DECLARE owner uuid := '11111111-1111-1111-1111-111111111111';
        attacker uuid := '22222222-2222-2222-2222-222222222222';
        admin uuid := '33333333-3333-3333-3333-333333333333';
BEGIN
  IF test_as(attacker, 'attacker@example.com', 'authenticated', $q$SELECT plan_for_user('11111111-1111-1111-1111-111111111111')$q$)
    THEN RAISE EXCEPTION 'plan_for_user must not answer for other users'; END IF;
  IF NOT test_as(attacker, 'attacker@example.com', 'authenticated', $q$SELECT plan_for_user('22222222-2222-2222-2222-222222222222')$q$)
    THEN RAISE EXCEPTION 'plan_for_user must answer for the caller'; END IF;
  IF NOT test_as(admin, 'admin@example.com', 'authenticated', $q$SELECT plan_for_user('11111111-1111-1111-1111-111111111111')$q$)
    THEN RAISE EXCEPTION 'admins may look up any plan'; END IF;
  IF test_as(NULL, NULL, 'anon', $q$SELECT plan_for_user('11111111-1111-1111-1111-111111111111')$q$)
    THEN RAISE EXCEPTION 'anon must not call plan_for_user'; END IF;
  -- service role / cron path (no JWT): still works
  IF plan_for_user(owner) IS NULL THEN RAISE EXCEPTION 'server-side lookup failed'; END IF;
  RAISE NOTICE '018 assertions passed';
END $$;
