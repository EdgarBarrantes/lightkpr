-- Shared fixtures for the behavioural assertions (users, one admin, helper).
\set ON_ERROR_STOP 1
INSERT INTO auth.users (id, email) VALUES
  ('11111111-1111-1111-1111-111111111111', 'owner@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'attacker@example.com'),
  ('33333333-3333-3333-3333-333333333333', 'admin@example.com');
INSERT INTO admin_users (user_id, role, is_active) VALUES ('33333333-3333-3333-3333-333333333333', 'super_admin', true);

-- Helper: run a statement as a given user and report whether it succeeded.
CREATE OR REPLACE FUNCTION test_as(p_user uuid, p_email text, p_role text, p_sql text)
RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', COALESCE(p_user::text, ''), true);
  PERFORM set_config('request.jwt.claims', CASE WHEN p_user IS NULL THEN '{}' ELSE json_build_object('sub', p_user, 'email', p_email, 'role', p_role, 'aal', 'aal1')::text END, true);
  EXECUTE format('SET LOCAL ROLE %I', p_role);
  BEGIN
    EXECUTE p_sql;
  EXCEPTION WHEN OTHERS THEN
    RESET ROLE;
    RETURN false;
  END;
  RESET ROLE;
  RETURN true;
END $$;

