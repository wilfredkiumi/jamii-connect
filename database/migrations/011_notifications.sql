-- In-app notifications and per-member notification preferences.
--
-- Every notification is stored for the in-app inbox (the bell). Push to the
-- phone and the email digest are controlled by notification_preferences; a
-- member with no row gets the defaults below.

CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  -- connections | events | posts | forums | invites | system
  category TEXT NOT NULL,
  -- e.g. connection_request, connection_accepted, event_rsvp, post_like, forum_reply, invite_joined
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  url TEXT,
  actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications (user_id) WHERE read_at IS NULL;

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  -- Per category: {"connections": true, "posts": false, ...}. Missing keys mean on.
  push JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Personal email round-up of activity and recommendations.
  digest_frequency TEXT NOT NULL DEFAULT 'weekly' CHECK (digest_frequency IN ('daily', 'weekly', 'off')),
  last_digest_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notification_prefs_digest ON notification_preferences (digest_frequency, last_digest_at);
