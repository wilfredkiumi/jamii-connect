-- Members can block each other (App Store guideline 1.2 for apps with
-- user-generated content). A block hides each member's posts and profile from
-- the other and stops connection requests both ways. See src/lib/db/blocks.ts.
--
-- Safe to run more than once. Run BEFORE deploying the code that reads it.

CREATE TABLE IF NOT EXISTS member_blocks (
  blocker_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
CREATE INDEX IF NOT EXISTS idx_member_blocks_blocked ON member_blocks (blocked_id);
