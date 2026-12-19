-- Member photos: the gallery on a profile and the photos attached to posts.
-- Safe to run more than once. Run BEFORE deploying the code that reads it:
-- the feed query joins this table.

-- 1. One row per stored photo. post_id is NULL for gallery photos.
CREATE TABLE IF NOT EXISTS photos (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  url TEXT NOT NULL UNIQUE,
  position SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_photos_user ON photos (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_photos_post ON photos (post_id, position) WHERE post_id IS NOT NULL;

-- 2. Let members report a single photo.
ALTER TABLE content_reports DROP CONSTRAINT IF EXISTS content_reports_content_type_check;
ALTER TABLE content_reports ADD CONSTRAINT content_reports_content_type_check
  CHECK (content_type IN
    ('post','job','event','service','forum_topic','forum_post','profile','photo'));
