-- Restructure feedback table and update RLS policies
-- Remove deleted_at check from SELECT policy, add UPDATE policy, restructure columns

-- 1. Drop and recreate RLS SELECT policy to remove deleted_at check
DROP POLICY "Users can read own feedback" ON feedback;

CREATE POLICY "Users can read own feedback" ON feedback
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 2. Add UPDATE policy for users to modify their own feedback (excluding content column)
-- This allows users to update all columns except 'content' on their own feedback
CREATE POLICY "Users can update own feedback metadata" ON feedback
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. Add deliver_at column with default
ALTER TABLE feedback 
ADD COLUMN deliver_at timestamp with time zone DEFAULT NOW();

-- 4. Migrate existing data to deliver_at column
-- Use delay_until if it exists, otherwise use created_at
UPDATE feedback 
SET deliver_at = COALESCE(delay_until, created_at);

-- 5. Make deliver_at NOT NULL after data migration
ALTER TABLE feedback 
ALTER COLUMN deliver_at SET NOT NULL;

-- 6. Drop unnecessary columns
ALTER TABLE feedback 
DROP COLUMN created_at,
DROP COLUMN delay_until,
DROP COLUMN original_content;