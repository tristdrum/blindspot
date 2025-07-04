-- Add email notification system for feedback digests
-- This migration adds support for sending daily email digests of unread feedback

-- 1. Create enum type for email status tracking
CREATE TYPE email_status AS ENUM ('pending', 'sent', 'failed');

-- 2. Add email_sent column to feedback table
ALTER TABLE feedback 
ADD COLUMN email_sent email_status DEFAULT 'pending' NOT NULL;

-- 3. Create user_preferences table for notification settings
CREATE TABLE user_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  timezone text NOT NULL DEFAULT 'UTC',
  email_notifications_enabled boolean NOT NULL DEFAULT true,
  notification_time time NOT NULL DEFAULT '07:00:00',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on user_preferences
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

-- Users can read their own preferences
CREATE POLICY "Users can read own preferences" ON user_preferences
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can insert their own preferences
CREATE POLICY "Users can insert own preferences" ON user_preferences
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own preferences
CREATE POLICY "Users can update own preferences" ON user_preferences
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. Create email_notification_log table for tracking sent emails
CREATE TABLE email_notification_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  feedback_ids uuid[] NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL CHECK (status IN ('success', 'failed')),
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on email_notification_log
ALTER TABLE email_notification_log ENABLE ROW LEVEL SECURITY;

-- Only authenticated users can read their own logs
CREATE POLICY "Users can read own notification logs" ON email_notification_log
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 5. Create indexes for performance
CREATE INDEX idx_feedback_email_sent ON feedback(email_sent) WHERE email_sent = 'pending';
CREATE INDEX idx_feedback_user_deliver_email ON feedback(user_id, deliver_at, email_sent);
CREATE INDEX idx_user_preferences_user_id ON user_preferences(user_id);
CREATE INDEX idx_notification_log_user_sent ON email_notification_log(user_id, sent_at);

-- 6. Function to validate and set user timezone
CREATE OR REPLACE FUNCTION set_user_timezone(p_user_id uuid, p_timezone text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Check if timezone exists in pg_timezone_names
  IF NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = p_timezone) THEN
    RAISE EXCEPTION 'Invalid timezone: %', p_timezone;
  END IF;
  
  -- Insert or update user preferences
  INSERT INTO user_preferences (user_id, timezone)
  VALUES (p_user_id, p_timezone)
  ON CONFLICT (user_id) 
  DO UPDATE SET 
    timezone = EXCLUDED.timezone,
    updated_at = now();
    
  RETURN true;
END;
$$;

-- 7. Function to get users who need email notifications
CREATE OR REPLACE FUNCTION get_users_for_email_digest(p_hour integer)
RETURNS TABLE (
  user_id uuid,
  email text,
  timezone text,
  feedback_count bigint
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN QUERY
  WITH user_local_times AS (
    -- Calculate current local time for each user
    SELECT 
      u.id as user_id,
      u.email,
      COALESCE(up.timezone, 'UTC') as timezone,
      EXTRACT(hour FROM (now() AT TIME ZONE COALESCE(up.timezone, 'UTC'))) as local_hour,
      COALESCE(up.notification_time, '07:00:00'::time) as notification_time,
      COALESCE(up.email_notifications_enabled, true) as notifications_enabled
    FROM auth.users u
    LEFT JOIN user_preferences up ON u.id = up.user_id
  )
  SELECT 
    ult.user_id,
    ult.email,
    ult.timezone,
    COUNT(f.id) as feedback_count
  FROM user_local_times ult
  INNER JOIN feedback f ON f.user_id = ult.user_id
  WHERE 
    -- User has notifications enabled
    ult.notifications_enabled = true
    -- It's the right hour in their timezone
    AND ult.local_hour = EXTRACT(hour FROM ult.notification_time)
    -- The hour matches the parameter (for cron job filtering)
    AND ult.local_hour = p_hour
    -- Feedback is delivered and unread
    AND f.deliver_at <= now()
    AND f.is_read = false
    -- Email hasn't been sent
    AND f.email_sent = 'pending'
    -- Not deleted or archived
    AND f.deleted_at IS NULL
    AND f.archived_at IS NULL
  GROUP BY ult.user_id, ult.email, ult.timezone
  HAVING COUNT(f.id) > 0;
END;
$$;

-- 8. Function to mark feedback emails as sent
CREATE OR REPLACE FUNCTION mark_feedback_emails_sent(p_user_id uuid, p_feedback_ids uuid[], p_status email_status)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE feedback
  SET email_sent = p_status
  WHERE 
    user_id = p_user_id
    AND id = ANY(p_feedback_ids)
    AND email_sent = 'pending';
END;
$$;

-- 9. Add updated_at trigger for user_preferences
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_user_preferences_updated_at
  BEFORE UPDATE ON user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();