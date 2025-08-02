-- Migration: Add set_user_timezone RPC function
-- Created at: 2025-08-02 17:52:00 UTC

CREATE OR REPLACE FUNCTION public.set_user_timezone(timezone_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Validate timezone exists in pg_timezone_names
  IF NOT EXISTS (
    SELECT 1 FROM pg_timezone_names WHERE name = timezone_name
  ) THEN
    RAISE EXCEPTION 'Invalid timezone: %', timezone_name;
  END IF;
  
  -- Update user preferences with the new timezone
  UPDATE public.user_preferences 
  SET timezone = timezone_name,
      updated_at = NOW()
  WHERE user_id = auth.uid();
  
  -- If no row exists, create one
  IF NOT FOUND THEN
    INSERT INTO public.user_preferences (user_id, timezone, created_at, updated_at)
    VALUES (auth.uid(), timezone_name, NOW(), NOW());
  END IF;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.set_user_timezone(text) TO authenticated;

-- Add comment for documentation
COMMENT ON FUNCTION public.set_user_timezone(text) IS 'Sets the timezone for the current authenticated user with IANA timezone validation';