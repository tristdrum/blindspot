/*
  # Add SECURITY DEFINER function for unarchiving feedback
  
  This creates a secure function that bypasses RLS to perform unarchives.
  The function still enforces that users can only unarchive their own feedback.
*/

-- Create SECURITY DEFINER function for unarchiving
CREATE OR REPLACE FUNCTION unarchive_feedback(feedback_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow users to unarchive their own feedback
  UPDATE feedback 
  SET archived_at = NULL
  WHERE id = feedback_id 
    AND user_id = auth.uid()
    AND archived_at IS NOT NULL
    AND deleted_at IS NULL;
    
  -- Throw error if no rows were updated (user doesn't own feedback or not archived)
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Feedback not found, not archived, or you do not have permission to unarchive it';
  END IF;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION unarchive_feedback TO authenticated;