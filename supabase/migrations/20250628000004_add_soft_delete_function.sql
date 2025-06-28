/*
  # Add SECURITY DEFINER function for soft delete
  
  This creates a secure function that bypasses RLS to perform soft deletes.
  The function still enforces that users can only delete their own feedback.
*/

-- Create SECURITY DEFINER function for soft delete
CREATE OR REPLACE FUNCTION soft_delete_feedback(feedback_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow users to delete their own feedback
  UPDATE feedback 
  SET deleted_at = now()
  WHERE id = feedback_id 
    AND user_id = auth.uid()
    AND deleted_at IS NULL;
    
  -- Throw error if no rows were updated (user doesn't own feedback or already deleted)
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Feedback not found or you do not have permission to delete it';
  END IF;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION soft_delete_feedback TO authenticated;