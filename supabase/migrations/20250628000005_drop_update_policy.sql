/*
  # Drop UPDATE policy since we're using SECURITY DEFINER function
  
  Since we're now using a SECURITY DEFINER function for soft deletes,
  we no longer need the UPDATE policy which was causing issues.
*/

-- Drop the UPDATE policy as it's no longer needed
DROP POLICY IF EXISTS "Users can update own feedback" ON feedback;
DROP POLICY IF EXISTS "Users can soft delete own feedback" ON feedback;