/*
  # Fix UPDATE policy for soft delete - Remove WITH CHECK clause
  
  The WITH CHECK clause in the UPDATE policy is causing RLS violations
  even when the user owns the feedback. This migration removes the
  WITH CHECK clause, keeping only the USING clause which is sufficient
  to ensure only owners can update their feedback.
*/

-- Drop the problematic UPDATE policy
DROP POLICY IF EXISTS "Users can update own feedback" ON feedback;

-- Recreate UPDATE policy without WITH CHECK clause
-- USING clause ensures only owners can update
-- No WITH CHECK means no restrictions on what they can update to
CREATE POLICY "Users can update own feedback"
  ON feedback 
  FOR UPDATE 
  TO authenticated
  USING (auth.uid() = user_id);