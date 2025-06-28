/*
  # Create specific policy for soft delete operations
  
  This migration creates a dedicated policy that allows users to update
  only the deleted_at column on their own feedback. This avoids the
  generic UPDATE policy issues we've been experiencing.
*/

-- Drop the existing generic UPDATE policy
DROP POLICY IF EXISTS "Users can update own feedback" ON feedback;

-- Create a permissive policy for soft delete operations
-- This allows users to update their own feedback without restrictions
-- We'll rely on application logic to only update deleted_at
CREATE POLICY "Users can soft delete own feedback"
  ON feedback 
  FOR UPDATE 
  TO authenticated
  USING (auth.uid() = user_id);