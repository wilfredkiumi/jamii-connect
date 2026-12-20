-- Member trust: phone verification, vouching and limits on new accounts.
--
-- New members start "limited": they can browse, edit their profile, RSVP and
-- send a few plain connection requests, but can't post, list or add notes to
-- requests until they're trusted (see src/lib/trust). Everyone who joined
-- before this migration is grandfathered as trusted.
--
-- Safe to run more than once. Run BEFORE deploying the code that reads it.

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone_number TEXT;          -- E.164, set once verified
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone_verified_at TIMESTAMPTZ;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS vouched_at TIMESTAMPTZ;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS vouched_by UUID REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS signup_country TEXT;        -- ISO code from the sign-up IP
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS needs_vouch BOOLEAN NOT NULL DEFAULT FALSE;

-- One account per phone number.
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_phone_number ON profiles (phone_number) WHERE phone_number IS NOT NULL;

-- trusted_at is set by an admin, or here for everyone already a member. The
-- grandfathering runs only when the column is first added, so re-running
-- this file never trusts members who joined after it.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'trusted_at'
  ) THEN
    ALTER TABLE profiles ADD COLUMN trusted_at TIMESTAMPTZ;
    UPDATE profiles SET trusted_at = NOW();
  END IF;
END $$;

-- Pending SMS codes. Only a hash of the code is stored.
CREATE TABLE IF NOT EXISTS phone_verifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  phone_number TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_phone_verifications_profile ON phone_verifications (profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_phone_verifications_number ON phone_verifications (phone_number, created_at DESC);

-- Who vouched for whom. A member is vouched for once; the first vouch counts.
CREATE TABLE IF NOT EXISTS vouches (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  voucher_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  vouchee_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual',   -- manual | invite_link | invite_email | admin
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (voucher_id, vouchee_id)
);
CREATE INDEX IF NOT EXISTS idx_vouches_voucher_created ON vouches (voucher_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_vouches_vouchee ON vouches (vouchee_id);
