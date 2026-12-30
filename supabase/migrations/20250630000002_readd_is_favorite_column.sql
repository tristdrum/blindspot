-- Add is_favorite column to feedback table (this failed to add in an earlier migration)
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN DEFAULT FALSE;
