-- Add automatic default user preferences creation for new users
-- This migration creates a trigger that automatically creates user_preferences 
-- records when new users sign up

-- Create the trigger function
CREATE OR REPLACE FUNCTION create_default_user_preferences()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_timezone text;
BEGIN
  -- Extract timezone from user metadata, fallback to UTC
  user_timezone := COALESCE(
    NEW.raw_user_meta_data->>'timezone',
    'UTC'
  );
  
  -- Validate timezone against PostgreSQL's timezone names
  -- If invalid, fallback to UTC
  IF NOT EXISTS (
    SELECT 1 FROM pg_timezone_names WHERE name = user_timezone
  ) THEN
    user_timezone := 'UTC';
  END IF;
  
  -- Create default user preferences
  INSERT INTO user_preferences (
    user_id,
    timezone,
    notification_time,
    email_notifications_enabled,
    created_at
  ) VALUES (
    NEW.id,
    user_timezone,
    '07:00:00'::time, -- Default to 7am notifications
    true, -- Enable email notifications by default
    now()
  );
  
  -- Log the creation for debugging
  RAISE NOTICE 'Created default user preferences for user % with timezone %', 
    NEW.id, user_timezone;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Failed to create user preferences for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- Create the trigger on auth.users table
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_default_user_preferences();

-- Add comment for documentation (function only, not trigger due to permissions)
COMMENT ON FUNCTION create_default_user_preferences() IS 'Automatically creates default user preferences when a new user signs up. Extracts timezone from user metadata or defaults to UTC.';