-- News and offers from Join Jamii itself (not sponsored emails from
-- businesses, which use marketing_topics). A member gets them only after
-- ticking the box at sign-up or turning the switch on in their settings.
--
-- Safe to run more than once. Run BEFORE deploying the code that reads it.

-- When and where the member said yes. NULL = no consent, so no news emails.
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS news_consent_at TIMESTAMPTZ;
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS news_consent_source TEXT;
-- When they last said no after saying yes.
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS news_withdrawn_at TIMESTAMPTZ;

-- Every news email sent by an admin.
CREATE TABLE IF NOT EXISTS news_sends (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  cta_url TEXT,
  cta_label TEXT,
  recipients INT NOT NULL DEFAULT 0,
  delivered INT NOT NULL DEFAULT 0,
  sent_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  sent_on DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);
-- One send per subject per day, so a double click can't email everyone twice.
CREATE UNIQUE INDEX IF NOT EXISTS idx_news_sends_subject_day ON news_sends (lower(subject), sent_on);
