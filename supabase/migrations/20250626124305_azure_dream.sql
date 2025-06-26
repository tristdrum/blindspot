/*
  # Create feedback table and security policies

  1. New Tables
    - `feedback`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `content` (text, the feedback content)
      - `original_content` (text, original content before AI rewriting)
      - `is_ai_rewritten` (boolean, whether AI was used)
      - `delay_until` (timestamptz, when to show the feedback)
      - `created_at` (timestamptz, when feedback was created)
      - `is_read` (boolean, whether user has read the feedback)

  2. Security
    - Enable RLS on `feedback` table
    - Add policy for users to read their own feedback
    - Add policy for anonymous users to insert feedback
    - Add policy for users to update their own feedback (mark as read)
*/

CREATE TABLE IF NOT EXISTS feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  original_content text,
  is_ai_rewritten boolean DEFAULT false,
  delay_until timestamptz,
  created_at timestamptz DEFAULT now(),
  is_read boolean DEFAULT false
);

ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

-- Policy for users to read their own feedback
CREATE POLICY "Users can read own feedback"
  ON feedback
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy for anonymous users to insert feedback
CREATE POLICY "Anyone can insert feedback"
  ON feedback
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Policy for users to update their own feedback (mark as read)
CREATE POLICY "Users can update own feedback"
  ON feedback
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_delay_until ON feedback(delay_until);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at);