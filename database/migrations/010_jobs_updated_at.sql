-- jobs has had an update_jobs_updated_at trigger since the first schema, but
-- never the updated_at column it writes to, so Postgres rejected every UPDATE
-- on jobs ("record "new" has no field "updated_at""). That broke editing,
-- closing and reopening a job, the view counter and paid promotion fulfilment.
-- Safe to run more than once. Run BEFORE deploying the code that relies on it.

ALTER TABLE jobs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;
-- Backfill with the creation time; pause the trigger so it doesn't overwrite it with NOW().
ALTER TABLE jobs DISABLE TRIGGER update_jobs_updated_at;
UPDATE jobs SET updated_at = COALESCE(created_at, NOW()) WHERE updated_at IS NULL;
ALTER TABLE jobs ENABLE TRIGGER update_jobs_updated_at;
ALTER TABLE jobs ALTER COLUMN updated_at SET DEFAULT NOW();
