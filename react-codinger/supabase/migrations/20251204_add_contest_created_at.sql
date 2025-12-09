-- Add created_at column if it doesn't exist
ALTER TABLE contests 
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT timezone('utc', now());

-- Backfill existing records
UPDATE contests
SET created_at = COALESCE(created_at, start_time, timezone('utc', now()))
WHERE created_at IS NULL;

-- Ensure index exists for ordering
CREATE INDEX IF NOT EXISTS idx_contests_created_at ON contests(created_at DESC);
