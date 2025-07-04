-- Fix mark_feedback_emails_sent function to remove non-existent updated_at column
-- This migration fixes the function that was trying to update a column that doesn't exist

-- Drop and recreate the function with the correct UPDATE statement
DROP FUNCTION IF EXISTS mark_feedback_emails_sent(uuid, uuid[], text);

CREATE OR REPLACE FUNCTION mark_feedback_emails_sent(
  p_user_id uuid,
  p_feedback_ids uuid[],
  p_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER -- Run with function owner's permissions
AS $$
BEGIN
  -- Update the email_sent status for the specified feedback
  -- Note: removed updated_at column reference as it doesn't exist in feedback table
  UPDATE feedback 
  SET 
    email_sent = p_status::email_status
  WHERE 
    id = ANY(p_feedback_ids)
    AND user_id = p_user_id;
    
  -- Log the operation for debugging
  RAISE NOTICE 'Updated % feedback items for user % to status %', 
    array_length(p_feedback_ids, 1), p_user_id, p_status;
END;
$$;

-- Add comment explaining the fix
COMMENT ON FUNCTION mark_feedback_emails_sent(uuid, uuid[], text) IS 'Marks feedback as sent/failed after email processing. Fixed to remove non-existent updated_at column reference.';