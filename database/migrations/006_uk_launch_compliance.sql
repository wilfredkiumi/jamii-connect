-- UK launch readiness: consent records, moderation, contact messages, account
-- deletion and refunds. Safe to run more than once.

-- 1. Terms and age confirmation. Set when the profile row is first created,
--    which only happens after the member ticked the signup confirmation.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS terms_version TEXT;

-- 2. Moderators. Grant by hand: UPDATE profiles SET is_admin = TRUE WHERE email = '...';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE;

-- 3. Content reports from the "Report" menus.
CREATE TABLE IF NOT EXISTS content_reports (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  reporter_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  content_type TEXT NOT NULL CHECK (content_type IN
    ('post','job','event','service','forum_topic','forum_post','profile')),
  content_id UUID NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN
    ('spam','scam','harassment','hate','illegal','misleading','other')),
  details TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','actioned','dismissed')),
  resolved_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  -- One open report per member per item; repeat clicks are ignored.
  UNIQUE (reporter_id, content_type, content_id)
);
CREATE INDEX IF NOT EXISTS idx_content_reports_status ON content_reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_content_reports_target ON content_reports (content_type, content_id);

-- 4. Contact form submissions (previously only written to the server log).
CREATE TABLE IF NOT EXISTS contact_messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  handled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON contact_messages (created_at DESC);

-- 5. Account deletion. Payment rows are financial records and must be kept
--    (HMRC: six years), so they survive the profile with profile_id set to NULL.
--    The original column was declared SET NULL *and* NOT NULL, which made any
--    profile with a payment impossible to delete.
ALTER TABLE payments ALTER COLUMN profile_id DROP NOT NULL;

-- 6. Refunds: tickets are kept for the organiser's records but marked refunded.
ALTER TABLE event_tickets ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'valid';
DO $$ BEGIN
  ALTER TABLE event_tickets ADD CONSTRAINT event_tickets_status_check
    CHECK (status IN ('valid','refunded','cancelled'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ;
