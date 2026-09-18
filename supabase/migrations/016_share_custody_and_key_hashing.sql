-- Migration 016: Share custody cap and key hashing
-- Date: 2026-09-18
--
-- 1. secrets.verification_hash held the raw beacon encryption key. It now holds a
--    SHA-256 digest; existing raw keys are hashed in place. The client sends only the
--    digest from now on.
-- 2. The ML-KEM ciphertext travels inside each share, so the server no longer stores it.
-- 3. LightKPR may store fewer than `threshold` shares of a beacon unless the owner opts
--    in to server custody (secrets.allow_server_custody). Enforced by triggers.
-- Idempotent.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- The ML-KEM ciphertext travels inside each share; the server does not need it.
ALTER TABLE secrets DROP COLUMN IF EXISTS mlkem_ciphertext;
ALTER TABLE secrets ADD COLUMN IF NOT EXISTS allow_server_custody boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN secrets.allow_server_custody IS 'When true the owner has explicitly allowed LightKPR to hold enough shares to reconstruct the beacon.';

-- verification_hash held the raw AES key. Hash any value that is not already a SHA-256 hex digest.
UPDATE secrets
SET verification_hash = encode(digest(verification_hash, 'sha256'), 'hex')
WHERE verification_hash IS NOT NULL
  AND verification_hash !~ '^[0-9a-f]{64}$';
COMMENT ON COLUMN secrets.verification_hash IS 'SHA-256 hex digest of the beacon encryption key. The key itself never reaches the server.';


-- secret_shares: cap how many shares the server may hold
CREATE OR REPLACE FUNCTION enforce_share_custody_limit()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_threshold integer;
  v_allow boolean;
  v_count integer;
BEGIN
  SELECT threshold, allow_server_custody INTO v_threshold, v_allow FROM secrets WHERE id = NEW.secret_id;
  IF v_allow OR NEW.share_data IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT count(*) INTO v_count
  FROM secret_shares
  WHERE secret_id = NEW.secret_id AND share_data IS NOT NULL AND id IS DISTINCT FROM NEW.id;
  IF v_count + 1 >= v_threshold THEN
    RAISE EXCEPTION 'LightKPR can hold at most % share(s) of this beacon (threshold %). Keep the remaining shares offline, or enable server custody for this beacon.',
      v_threshold - 1, v_threshold USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS secret_shares_custody_limit ON secret_shares;
CREATE TRIGGER secret_shares_custody_limit
  BEFORE INSERT OR UPDATE OF share_data ON secret_shares
  FOR EACH ROW EXECUTE FUNCTION enforce_share_custody_limit();

CREATE OR REPLACE FUNCTION enforce_custody_downgrade()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  IF OLD.allow_server_custody AND NOT NEW.allow_server_custody THEN
    SELECT count(*) INTO v_count FROM secret_shares WHERE secret_id = NEW.id AND share_data IS NOT NULL;
    IF v_count >= NEW.threshold THEN
      RAISE EXCEPTION 'Remove stored shares before disabling server custody (% stored, threshold %)', v_count, NEW.threshold
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS secrets_custody_downgrade ON secrets;
CREATE TRIGGER secrets_custody_downgrade
  BEFORE UPDATE OF allow_server_custody ON secrets
  FOR EACH ROW EXECUTE FUNCTION enforce_custody_downgrade();


GRANT EXECUTE ON FUNCTION enforce_share_custody_limit(), enforce_custody_downgrade() TO anon, authenticated;
