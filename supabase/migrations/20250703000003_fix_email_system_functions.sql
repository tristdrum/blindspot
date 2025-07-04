-- Fix email system functions with correct permissions and types
-- This migration consolidates all the fixes applied to make the email system work

-- 1. Update get_users_for_email_digest function with correct types and permissions
DROP FUNCTION IF EXISTS get_users_for_email_digest(integer);

CREATE OR REPLACE FUNCTION get_users_for_email_digest(p_hour integer)
RETURNS TABLE(
  user_id uuid,
  email character varying(255), -- Match auth.users.email type
  timezone text,
  feedback_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER -- Run with function owner's permissions to access auth.users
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

-- 2. Update mark_feedback_emails_sent function with correct permissions
DROP FUNCTION IF EXISTS mark_feedback_emails_sent(uuid, uuid[], text);

CREATE OR REPLACE FUNCTION mark_feedback_emails_sent(
  p_user_id uuid,
  p_feedback_ids uuid[],
  p_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER -- Run with function owner's permissions
AS $$
BEGIN
  -- Update the email_sent status for the specified feedback
  UPDATE feedback 
  SET 
    email_sent = p_status::email_status,
    updated_at = now()
  WHERE 
    id = ANY(p_feedback_ids)
    AND user_id = p_user_id;
    
  -- Log the operation
  RAISE NOTICE 'Updated % feedback items for user % to status %', 
    array_length(p_feedback_ids, 1), p_user_id, p_status;
END;
$$;

-- 3. Fix the manual trigger function to use correct URL and auth
CREATE OR REPLACE FUNCTION trigger_email_digest_manually(p_hour integer DEFAULT NULL)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_request_id bigint;
  v_hour integer;
BEGIN
  -- Use provided hour or current hour
  v_hour := COALESCE(p_hour, EXTRACT(hour FROM NOW() AT TIME ZONE 'UTC'));
  
  -- Make the HTTP request using the same URL and auth as the cron job
  SELECT net.http_post(
    url := 'https://qhporcxkujdqindxevyn.supabase.co/functions/v1/send-feedback-digest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFocG9yY3hrdWpkcWluZHhldnluIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MDk0MTg0MCwiZXhwIjoyMDY2NTE3ODQwfQ.8s6vGwfK_-Js4nb-QKUGZWEYxLgUOpH3oF9LO6zyLMU'
    ),
    body := jsonb_build_object('hour', v_hour),
    timeout_milliseconds := 10000
  ) INTO v_request_id;
  
  RETURN v_request_id;
END;
$$;

-- Add comment to explain what was fixed
COMMENT ON FUNCTION get_users_for_email_digest(integer) IS 'Gets users who need email notifications at a specific hour. Fixed to use SECURITY DEFINER and correct return types.';
COMMENT ON FUNCTION mark_feedback_emails_sent(uuid, uuid[], text) IS 'Marks feedback as sent/failed after email processing. Fixed to use SECURITY DEFINER.';
COMMENT ON FUNCTION trigger_email_digest_manually(integer) IS 'Manually trigger email digest for testing. Fixed to use correct URL and authentication.';