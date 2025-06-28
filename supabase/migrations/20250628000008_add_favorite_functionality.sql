-- Add is_favorite column to feedback table
ALTER TABLE feedback ADD COLUMN is_favorite BOOLEAN DEFAULT FALSE;