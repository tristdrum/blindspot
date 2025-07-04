-- Add helper functions for timezone operations

-- Function to get all available timezones
CREATE OR REPLACE FUNCTION get_available_timezones()
RETURNS TABLE (
  name text,
  abbrev text,
  utc_offset interval,
  is_dst boolean
)
LANGUAGE sql
STABLE
AS $$
  SELECT 
    name,
    abbrev,
    utc_offset,
    is_dst
  FROM pg_timezone_names
  ORDER BY name;
$$;

-- Function to search timezones by name
CREATE OR REPLACE FUNCTION search_timezones(search_term text)
RETURNS TABLE (
  name text,
  abbrev text,
  utc_offset interval,
  is_dst boolean
)
LANGUAGE sql
STABLE
AS $$
  SELECT 
    name,
    abbrev,
    utc_offset,
    is_dst
  FROM pg_timezone_names
  WHERE name ILIKE '%' || search_term || '%'
  ORDER BY name
  LIMIT 50;
$$;

-- Function to validate timezone exists
CREATE OR REPLACE FUNCTION is_valid_timezone(timezone_name text)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM pg_timezone_names WHERE name = timezone_name
  );
$$;

-- Function to get current time in user's timezone
CREATE OR REPLACE FUNCTION get_user_current_time(p_user_id uuid)
RETURNS timestamptz
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_timezone text;
BEGIN
  -- Get user's timezone preference
  SELECT timezone INTO v_timezone
  FROM user_preferences
  WHERE user_id = p_user_id;
  
  -- Default to UTC if no preference
  v_timezone := COALESCE(v_timezone, 'UTC');
  
  -- Return current time in user's timezone
  RETURN NOW() AT TIME ZONE v_timezone;
END;
$$;