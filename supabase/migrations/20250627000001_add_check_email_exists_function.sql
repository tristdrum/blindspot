/*
  Add RPC function to check if an email exists in auth.users
  This allows the frontend to safely check user existence without exposing sensitive data
*/

CREATE OR REPLACE FUNCTION check_email_exists(user_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_count integer;
BEGIN
  -- Check if email exists in auth.users
  SELECT COUNT(*) INTO user_count
  FROM auth.users
  WHERE email = user_email;

  -- Return true if user exists, false otherwise
  RETURN user_count > 0;
END;
$$;

-- Grant execute permission to anonymous users
GRANT EXECUTE ON FUNCTION check_email_exists(text) TO anon;
GRANT EXECUTE ON FUNCTION check_email_exists(text) TO authenticated;