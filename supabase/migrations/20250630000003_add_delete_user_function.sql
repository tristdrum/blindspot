/*
  Add RPC function to allow users to delete their own account
  This function will delete the user from auth.users table using SECURITY DEFINER
  to bypass RLS restrictions
*/

CREATE OR REPLACE FUNCTION delete_user()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_id uuid;
  result json;
BEGIN
  -- Get the current user's ID
  user_id := auth.uid();
  
  -- Check if user is authenticated
  IF user_id IS NULL THEN
    RETURN json_build_object('error', 'User not authenticated');
  END IF;

  -- Delete the user from auth.users
  -- This will cascade and delete all related data due to foreign key constraints
  DELETE FROM auth.users WHERE id = user_id;
  
  -- Check if the deletion was successful
  IF NOT FOUND THEN
    RETURN json_build_object('error', 'User not found or already deleted');
  END IF;
  
  RETURN json_build_object('success', true, 'message', 'User account deleted successfully');
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object('error', SQLERRM);
END;
$$;