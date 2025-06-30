/*
  Add RPC function to check if a user exists in auth.users
  This allows the frontend to validate user existence before showing feedback forms
*/

CREATE OR REPLACE FUNCTION check_user_exists(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Check if user exists in auth.users table
  RETURN EXISTS (
    SELECT 1 
    FROM auth.users 
    WHERE id = user_id
  );
END;
$$;