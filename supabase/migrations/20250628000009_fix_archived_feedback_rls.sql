-- Fix RLS policy to allow reading archived feedback
-- The previous policy blocked archived feedback access with "archived_at IS NULL"

-- Drop existing policy
DROP POLICY "Users can read own feedback" ON feedback;

-- Create new policy that allows reading both active and archived feedback
-- Removes the archived_at IS NULL restriction while keeping security intact
CREATE POLICY "Users can read own feedback" ON feedback
  FOR SELECT
  TO authenticated
  USING ((auth.uid() = user_id) AND (deleted_at IS NULL));