-- Migration 018: Scope plan lookups to the caller
-- Date: 2026-09-18
--
-- plan_for_user() was executable by any authenticated user for any user id, which let
-- one user learn whether another user pays. It now only answers for the caller (or an
-- admin); server-side callers (service role, cron) have no auth.uid() and are unaffected.
-- Idempotent.

CREATE OR REPLACE FUNCTION plan_for_user(p_user_id uuid)
RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_plan text;
BEGIN
  IF auth.uid() IS NOT NULL AND p_user_id IS DISTINCT FROM auth.uid() AND NOT is_admin() THEN
    RAISE EXCEPTION 'Not authorized for this user' USING ERRCODE = '42501';
  END IF;
  SELECT plan_type INTO v_plan
  FROM subscriptions
  WHERE user_id = p_user_id AND status = 'active' AND (expires_at IS NULL OR expires_at > now())
  ORDER BY CASE plan_type WHEN 'unlimited' THEN 3 WHEN 'lite' THEN 2 ELSE 1 END DESC
  LIMIT 1;
  RETURN COALESCE(v_plan, 'free');
END;
$$;

REVOKE EXECUTE ON FUNCTION plan_for_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION plan_for_user(uuid) TO authenticated, service_role;
