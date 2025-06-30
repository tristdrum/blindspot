/*
  Update get_user_nickname function to return NULL when user doesn't exist
  This allows frontend to check user existence and get nickname in a single call
*/

CREATE OR REPLACE FUNCTION get_user_nickname(user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_nickname text;
  user_exists boolean;
BEGIN
  -- Check if user exists and get nickname in one query
  SELECT 
    true,
    COALESCE(
      (raw_user_meta_data->>'nickname')::text,
      'someone'
    )
  INTO user_exists, user_nickname
  FROM auth.users
  WHERE id = user_id;

  -- Return NULL if user doesn't exist (allows frontend to detect deleted accounts)
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- Return nickname or 'someone' if user exists
  RETURN user_nickname;
END;
$$;