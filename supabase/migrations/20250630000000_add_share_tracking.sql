-- Add share tracking functionality
-- Track when users share their link on different platforms

-- 1. Create user_share_history table
CREATE TABLE IF NOT EXISTS user_share_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  platform text NOT NULL,
  shared_at timestamptz DEFAULT NOW() NOT NULL,
  created_at timestamptz DEFAULT NOW() NOT NULL
);

-- 2. Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_share_history_user_id ON user_share_history(user_id);
CREATE INDEX IF NOT EXISTS idx_user_share_history_platform ON user_share_history(platform);
CREATE INDEX IF NOT EXISTS idx_user_share_history_shared_at ON user_share_history(shared_at DESC);

-- 3. Enable RLS
ALTER TABLE user_share_history ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies
-- Users can read their own share history
CREATE POLICY "Users can read own share history"
  ON user_share_history
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can insert their own share history
CREATE POLICY "Users can insert own share history"
  ON user_share_history
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 5. Create a function to get the latest share timestamp for each platform
CREATE OR REPLACE FUNCTION get_latest_share_timestamps(p_user_id uuid)
RETURNS TABLE(platform text, last_shared_at timestamptz)
LANGUAGE sql
STABLE
AS $$
  SELECT DISTINCT ON (platform) 
    platform, 
    shared_at as last_shared_at
  FROM user_share_history
  WHERE user_id = p_user_id
  ORDER BY platform, shared_at DESC;
$$;