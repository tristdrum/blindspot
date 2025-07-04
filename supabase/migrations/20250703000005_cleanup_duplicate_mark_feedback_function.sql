-- Clean up duplicate mark_feedback_emails_sent function
-- This migration removes the old text-based version that was causing function overloading conflicts

-- Drop the old text-based version of the function (if it exists)
-- This prevents PostgreSQL from being unable to choose between:
-- - mark_feedback_emails_sent(uuid, uuid[], text) 
-- - mark_feedback_emails_sent(uuid, uuid[], email_status)
DROP FUNCTION IF EXISTS mark_feedback_emails_sent(uuid, uuid[], text);

-- Ensure only the email_status version remains
-- This function should already exist from previous migrations:
-- mark_feedback_emails_sent(p_user_id uuid, p_feedback_ids uuid[], p_status email_status)

-- Add comment explaining the cleanup
COMMENT ON FUNCTION mark_feedback_emails_sent(uuid, uuid[], email_status) IS 'Marks feedback as sent/failed after email processing. Uses email_status enum type to prevent function overloading conflicts.';