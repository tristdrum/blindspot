/*
  # Fix RLS policy for soft delete operations

  The current UPDATE policy is causing a "new row violates row-level security policy" 
  error when trying to soft delete feedback. This migration recreates the policy
  to ensure proper soft delete functionality.

  Issue: WITH CHECK clause was preventing soft delete operations
  Solution: Recreate the UPDATE policy with explicit permissions
*/

-- Drop and recreate the UPDATE policy to fix soft delete issues
DROP POLICY IF EXISTS "Users can update own feedback" ON feedback;

CREATE POLICY "Users can update own feedback"
  ON feedback
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);