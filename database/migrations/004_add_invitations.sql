-- Invitation links: members invite each other via shareable codes (WhatsApp,
-- email, DMs). Each profile can hold one active invite code; invitees who sign
-- up with the code are attributed to the inviter for community growth tracking
-- and (later) referral rewards.
CREATE TABLE IF NOT EXISTS invitations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  inviter_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  invitee_email TEXT,
  invitee_profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending',   -- pending | claimed | expired
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  claimed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_invitations_code ON invitations (code);
CREATE INDEX IF NOT EXISTS idx_invitations_inviter ON invitations (inviter_id);
CREATE INDEX IF NOT EXISTS idx_invitations_status ON invitations (status);

-- Convenience view: how many people each inviter has brought in.
CREATE OR REPLACE VIEW invitation_stats AS
SELECT
  inviter_id,
  COUNT(*) FILTER (WHERE status = 'claimed') AS claimed_count,
  COUNT(*) FILTER (WHERE status = 'pending') AS pending_count,
  COUNT(*) AS total_count
FROM invitations
GROUP BY inviter_id;
