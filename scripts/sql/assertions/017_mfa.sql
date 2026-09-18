-- Assertions for migration 017 (native MFA policy).
DO $$
DECLARE owner uuid := '11111111-1111-1111-1111-111111111111';
        attacker uuid := '22222222-2222-2222-2222-222222222222';
        admin uuid := '33333333-3333-3333-3333-333333333333';
        n int;
BEGIN
  IF to_regclass('public.totp_secrets') IS NOT NULL THEN RAISE EXCEPTION 'totp_secrets should be dropped'; END IF;
  -- A user with a verified factor is locked out at AAL1 and admitted at AAL2
  INSERT INTO auth.mfa_factors (user_id, status) VALUES (owner, 'verified');
  IF test_as(owner, 'owner@example.com', 'authenticated', $q$INSERT INTO contacts (user_id, full_name, email) VALUES ('11111111-1111-1111-1111-111111111111', 'Carol', 'carol@example.com')$q$)
    THEN RAISE EXCEPTION 'AAL1 session must not pass the MFA policy'; END IF;
  IF test_as(owner, 'owner@example.com', 'authenticated', $q$SELECT count(*) FROM secrets$q$) AND
     (SELECT count(*) FROM secrets WHERE user_id = owner) > 0 THEN
    -- SELECT succeeds but must return nothing under the restrictive policy
    PERFORM set_config('request.jwt.claim.sub', owner::text, true);
    PERFORM set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated', 'aal', 'aal1')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO n FROM secrets;
    RESET ROLE;
    IF n <> 0 THEN RAISE EXCEPTION 'AAL1 session read % secrets', n; END IF;
  END IF;
  PERFORM set_config('request.jwt.claim.sub', owner::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', owner, 'email', 'owner@example.com', 'role', 'authenticated', 'aal', 'aal2')::text, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO contacts (user_id, full_name, email) VALUES ('11111111-1111-1111-1111-111111111111', 'Carol', 'carol@example.com');
  RESET ROLE;
  -- Users without a factor are unaffected
  IF NOT test_as(attacker, 'attacker@example.com', 'authenticated', $q$INSERT INTO contacts (user_id, full_name, email) VALUES ('22222222-2222-2222-2222-222222222222', 'Dan', 'dan@example.com')$q$)
    THEN RAISE EXCEPTION 'users without MFA must not be blocked'; END IF;
  RAISE NOTICE '017 assertions passed';
END $$;
