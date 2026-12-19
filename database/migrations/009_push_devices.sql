-- Push notifications for the mobile app: one row per phone.
-- Safe to run more than once. Run BEFORE deploying the code that reads it.

CREATE TABLE IF NOT EXISTS push_devices (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  -- Expo push token, e.g. ExponentPushToken[xxxx]. A phone has one token, and
  -- it moves to whoever signed in on that phone last.
  expo_token TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL CHECK (platform IN ('ios', 'android')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_push_devices_profile ON push_devices (profile_id);
