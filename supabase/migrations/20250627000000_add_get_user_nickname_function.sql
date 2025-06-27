/*
  Add RPC function to get user nickname from auth.users metadata
  This allows the frontend to safely access user nicknames for feedback forms
*/

CREATE OR REPLACE FUNCTION get_user_nickname(user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_nickname text;
BEGIN
  -- Get nickname from auth.users raw_user_meta_data
  SELECT COALESCE(
    (raw_user_meta_data->>'nickname')::text,
    'someone'
  ) INTO user_nickname
  FROM auth.users
  WHERE id = user_id;

  -- Return 'someone' if user not found
  RETURN COALESCE(user_nickname, 'someone');
END;
$$;