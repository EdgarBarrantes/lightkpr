-- Emergency Release Function
-- Immediately releases all shares to assigned contacts via email
-- Critical for emergency beacon access

CREATE OR REPLACE FUNCTION trigger_emergency_release(p_secret_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_secret RECORD;
  v_contact RECORD;
  v_share RECORD;
  v_notification_id UUID;
  v_contacts_notified INT := 0;
BEGIN
  -- Get the secret and verify ownership
  SELECT s.*, u.id as owner_id
  INTO v_secret
  FROM secrets s
  JOIN auth.users u ON u.id = s.user_id
  WHERE s.id = p_secret_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Secret not found';
  END IF;

  -- Verify the caller owns this secret
  IF v_secret.user_id != auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized: You do not own this secret';
  END IF;

  -- Check if already released
  IF v_secret.is_revealed = TRUE THEN
    RAISE EXCEPTION 'Secret has already been released via emergency release';
  END IF;

  -- Mark secret as revealed
  UPDATE secrets
  SET
    is_revealed = TRUE,
    revealed_at = NOW()
  WHERE id = p_secret_id;

  -- Log the emergency release
  INSERT INTO audit_logs (
    user_id,
    action,
    resource_type,
    resource_id,
    details
  ) VALUES (
    v_secret.user_id,
    'emergency_release',
    'secret',
    p_secret_id,
    jsonb_build_object(
      'secret_id', p_secret_id,
      'description', v_secret.description,
      'timestamp', NOW(),
      'triggered_by', auth.uid()
    )
  );

  -- Queue notifications for all contacts with assigned shares
  FOR v_contact IN
    SELECT DISTINCT c.id, c.name, c.email
    FROM contacts c
    JOIN secret_shares ss ON ss.contact_id = c.id
    WHERE ss.secret_id = p_secret_id
      AND ss.share_data IS NOT NULL
  LOOP
    -- Get all shares for this contact (they might have multiple)
    FOR v_share IN
      SELECT share_data, share_index
      FROM secret_shares
      WHERE secret_id = p_secret_id
        AND contact_id = v_contact.id
      ORDER BY share_index
    LOOP
      -- Create notification for emergency share delivery
      INSERT INTO notifications (
        user_id,
        type,
        priority,
        subject,
        message,
        recipient_email,
        metadata,
        scheduled_for
      )
      VALUES (
        v_secret.user_id,
        'emergency_share_release',
        'high',
        '🚨 URGENT: Emergency Beacon Release',
        format(
          'This is an emergency release of a beacon share for: %s' || E'\n\n' ||
          'The owner has triggered an immediate release.' || E'\n\n' ||
          'Your share #%s is:' || E'\n' ||
          '%s' || E'\n\n' ||
          'Please keep this share secure. You will need it to restore the beacon.' || E'\n\n' ||
          'Visit https://lightkpr.com/restore to combine shares and access the beacon.',
          v_secret.description,
          v_share.share_index::text,
          v_share.share_data
        ),
        v_contact.email,
        jsonb_build_object(
          'secret_id', p_secret_id,
          'secret_description', v_secret.description,
          'contact_id', v_contact.id,
          'contact_name', v_contact.name,
          'share_index', v_share.share_index,
          'share_data', v_share.share_data,
          'emergency_release', true,
          'total_shares', v_secret.total_shares,
          'threshold', v_secret.threshold
        ),
        NOW() -- Send immediately
      )
      RETURNING id INTO v_notification_id;

    END LOOP;

    v_contacts_notified := v_contacts_notified + 1;
  END LOOP;

  -- Return success response
  RETURN jsonb_build_object(
    'success', TRUE,
    'secret_id', p_secret_id,
    'contacts_notified', v_contacts_notified,
    'released_at', NOW(),
    'message', format('Emergency release triggered successfully. Shares sent to %s contacts.', v_contacts_notified)
  );

EXCEPTION
  WHEN OTHERS THEN
    -- Log the error
    INSERT INTO audit_logs (
      user_id,
      action,
      resource_type,
      resource_id,
      details
    ) VALUES (
      auth.uid(),
      'emergency_release_failed',
      'secret',
      p_secret_id,
      jsonb_build_object(
        'error', SQLERRM,
        'error_detail', SQLSTATE,
        'timestamp', NOW()
      )
    );

    -- Re-raise the error
    RAISE;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION trigger_emergency_release(UUID) TO authenticated;

-- Add comment
COMMENT ON FUNCTION trigger_emergency_release(UUID) IS
'Immediately releases all shares to assigned contacts via email in case of emergency. Marks secret as revealed and queues high-priority notifications.';

-- Test query (commented out - uncomment to test with real data)
-- SELECT trigger_emergency_release('your-secret-id-uuid-here');
