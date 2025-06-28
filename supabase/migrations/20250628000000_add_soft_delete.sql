/*
  # Add soft delete functionality to feedback table

  1. Changes to feedback table
    - Add `deleted_at` (timestamptz, nullable) column
    
  2. Update RLS policies
    - Modify SELECT policy to exclude soft-deleted feedback
    - Allow users to soft delete their own feedback
*/

-- Add deleted_at column to feedback table
ALTER TABLE feedback ADD COLUMN deleted_at timestamptz;

-- Add index for performance on deleted_at column
CREATE INDEX IF NOT EXISTS idx_feedback_deleted_at ON feedback(deleted_at);

-- Drop and recreate the SELECT policy to exclude soft-deleted feedback
DROP POLICY IF EXISTS "Users can read own feedback" ON feedback;

CREATE POLICY "Users can read own feedback"
  ON feedback
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND deleted_at IS NULL);

-- The existing UPDATE policy already allows users to update their own feedback,
-- so it will work for soft deletion as well