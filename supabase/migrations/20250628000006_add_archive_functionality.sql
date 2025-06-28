/*
  # Add archive functionality to feedback table

  1. Changes to feedback table
    - Add `archived_at` (timestamptz, nullable) column
    
  2. Update RLS policies
    - Modify SELECT policy to exclude archived feedback from main view
    - Allow users to archive their own feedback
*/

-- Add archived_at column to feedback table
ALTER TABLE feedback ADD COLUMN archived_at timestamptz;

-- Add index for performance on archived_at column
CREATE INDEX IF NOT EXISTS idx_feedback_archived_at ON feedback(archived_at);

-- Drop and recreate the SELECT policy to exclude archived feedback
DROP POLICY IF EXISTS "Users can read own feedback" ON feedback;

CREATE POLICY "Users can read own feedback"
  ON feedback
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND deleted_at IS NULL AND archived_at IS NULL);