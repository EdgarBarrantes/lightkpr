-- Assertions for migration 016 (custody cap, key hashing).
DO $$
DECLARE owner uuid := '11111111-1111-1111-1111-111111111111';
        attacker uuid := '22222222-2222-2222-2222-222222222222';
        admin uuid := '33333333-3333-3333-3333-333333333333';
        n int;
BEGIN
  -- Raw keys stored by the old client are now digests
  INSERT INTO secrets (id, user_id, description, total_shares, threshold, verification_hash, check_in_interval)
    VALUES ('aaaaaaaa-0000-0000-0000-000000000003', owner, 'custody', 3, 2, 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', 30);
  UPDATE secrets SET verification_hash = encode(digest(verification_hash, 'sha256'), 'hex') WHERE verification_hash !~ '^[0-9a-f]{64}$';
  IF (SELECT verification_hash FROM secrets WHERE id = 'aaaaaaaa-0000-0000-0000-000000000003') !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'key not hashed'; END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'secrets' AND column_name = 'mlkem_ciphertext') THEN RAISE EXCEPTION 'mlkem_ciphertext should be dropped'; END IF;

  -- Custody cap: with threshold 2 only one share may be stored unless the owner opts in
  IF NOT test_as(owner, 'owner@example.com', 'authenticated',
    $q$SELECT send_share_to_contact('aaaaaaaa-0000-0000-0000-000000000003', 'cccccccc-0000-0000-0000-000000000001', 1, '{"share":"one"}')$q$)
    THEN RAISE EXCEPTION 'first share should be storable'; END IF;
  IF test_as(owner, 'owner@example.com', 'authenticated',
    $q$SELECT send_share_to_contact('aaaaaaaa-0000-0000-0000-000000000003', 'cccccccc-0000-0000-0000-000000000002', 2, '{"share":"two"}')$q$)
    THEN RAISE EXCEPTION 'second share must be blocked by the custody cap'; END IF;
  PERFORM test_as(owner, 'owner@example.com', 'authenticated',
    $q$UPDATE secrets SET allow_server_custody = true WHERE id = 'aaaaaaaa-0000-0000-0000-000000000003'$q$);
  IF NOT test_as(owner, 'owner@example.com', 'authenticated',
    $q$SELECT send_share_to_contact('aaaaaaaa-0000-0000-0000-000000000003', 'cccccccc-0000-0000-0000-000000000002', 2, '{"share":"two"}')$q$)
    THEN RAISE EXCEPTION 'second share should be storable after opt-in'; END IF;
  IF test_as(owner, 'owner@example.com', 'authenticated',
    $q$UPDATE secrets SET allow_server_custody = false WHERE id = 'aaaaaaaa-0000-0000-0000-000000000003'$q$)
    THEN RAISE EXCEPTION 'custody cannot be disabled while a threshold of shares is stored'; END IF;
  RAISE NOTICE '016 assertions passed';
END $$;
