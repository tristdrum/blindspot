-- Create SECURITY DEFINER function for toggling favorites
-- This allows users to toggle favorites on their own feedback regardless of RLS policies

CREATE OR REPLACE FUNCTION toggle_favorite(feedback_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update the is_favorite field for the specified feedback
  -- Only allow if the feedback belongs to the current user
  UPDATE feedback 
  SET is_favorite = NOT is_favorite
  WHERE id = feedback_id 
    AND user_id = auth.uid();
    
  -- Check if any rows were affected
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Feedback not found or access denied';
  END IF;
END;
$$;