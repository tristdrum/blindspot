-- Fix schema reference in user preferences trigger function
-- The trigger was failing because it couldn't find the user_preferences table
-- when running in auth schema context

-- Recreate the trigger function with proper schema qualification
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
  
  -- Create default user preferences with explicit schema reference
  INSERT INTO public.user_preferences (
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

-- Update comment
COMMENT ON FUNCTION create_default_user_preferences() IS 'Automatically creates default user preferences when a new user signs up. Fixed to use public.user_preferences schema reference.';