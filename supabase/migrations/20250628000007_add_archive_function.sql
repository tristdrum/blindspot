/*
  # Add SECURITY DEFINER function for archiving feedback
  
  This creates a secure function that bypasses RLS to perform archives.
  The function still enforces that users can only archive their own feedback.
*/

-- Create SECURITY DEFINER function for archiving
CREATE OR REPLACE FUNCTION archive_feedback(feedback_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow users to archive their own feedback
  UPDATE feedback 
  SET archived_at = now()
  WHERE id = feedback_id 
    AND user_id = auth.uid()
    AND archived_at IS NULL
    AND deleted_at IS NULL;
    
  -- Throw error if no rows were updated (user doesn't own feedback or already archived/deleted)
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Feedback not found or you do not have permission to archive it';
  END IF;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION archive_feedback TO authenticated;