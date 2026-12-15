-- Forum backend: topics and posts stored in Postgres so they are shared across
-- all users (the previous localStorage prototype only showed topics to the
-- browser that created them). Forums and categories themselves remain defined
-- in src/lib/forums-data.ts (static catalogue); this table holds the
-- user-generated content keyed by (category_slug, forum_slug).

CREATE TABLE IF NOT EXISTS forum_topics (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  category_slug TEXT NOT NULL,
  forum_slug TEXT NOT NULL,
  author_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  content TEXT NOT NULL,
  views_count INTEGER DEFAULT 0,
  replies_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (category_slug, forum_slug, slug)
);

CREATE INDEX IF NOT EXISTS idx_forum_topics_forum ON forum_topics (category_slug, forum_slug);
CREATE INDEX IF NOT EXISTS idx_forum_topics_created_at ON forum_topics (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_forum_topics_author ON forum_topics (author_id);

CREATE TABLE IF NOT EXISTS forum_posts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  topic_id UUID REFERENCES forum_topics(id) ON DELETE CASCADE NOT NULL,
  author_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  upvotes INTEGER DEFAULT 0,
  downvotes INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_forum_posts_topic ON forum_posts (topic_id);
CREATE INDEX IF NOT EXISTS idx_forum_posts_created_at ON forum_posts (created_at);

-- Trigger to keep updated_at fresh on replies.
CREATE TRIGGER update_forum_topics_updated_at BEFORE UPDATE ON forum_topics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_forum_posts_updated_at BEFORE UPDATE ON forum_posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Increment topic reply count whenever a post is added.
CREATE OR REPLACE FUNCTION increment_topic_replies()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE forum_topics SET replies_count = replies_count + 1 WHERE id = NEW.topic_id;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER forum_post_created AFTER INSERT ON forum_posts
  FOR EACH ROW EXECUTE FUNCTION increment_topic_replies();
