-- Migration: Add DELETE Policy (App-Breaking Issue #2)
-- Date: 2025-11-17
-- Description: Adds DELETE policy so users can delete their own secrets
-- Currently users can create, read, and update secrets but cannot delete them

-- Add DELETE policy for secrets
DROP POLICY IF EXISTS "Users can delete their own secrets" ON secrets;

CREATE POLICY "Users can delete their own secrets"
  ON secrets FOR DELETE
  USING (auth.uid() = user_id);

COMMENT ON POLICY "Users can delete their own secrets" ON secrets IS 'Allows users to delete their own secrets';
