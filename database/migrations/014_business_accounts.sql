-- Business accounts: brands that sell to the diaspora (banks, remittance,
-- property, travel). They apply, prove they own a company email domain, and
-- an admin approves them. Approved businesses get profiles.account_type =
-- 'business', a Business label on everything they post, and an exemption
-- from the diaspora-number rule for listings. They never get members' emails:
-- members opt in to topics and Jamii sends on the business's behalf.
--
-- Safe to run more than once. Run BEFORE deploying the code that reads it.

CREATE TABLE IF NOT EXISTS business_profiles (
  profile_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  registration_number TEXT,
  registration_country TEXT,
  website TEXT NOT NULL,
  domain TEXT NOT NULL,                   -- e.g. equitybank.co.ke, from the website
  work_email TEXT NOT NULL,               -- must be on `domain`
  email_verified_at TIMESTAMPTZ,
  category TEXT NOT NULL,                 -- one of the marketing topics
  description TEXT,
  contact_name TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'pending', 'approved', 'rejected', 'suspended')),
  review_note TEXT,
  reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_business_profiles_status ON business_profiles (status, submitted_at);
-- One approved business per domain.
CREATE UNIQUE INDEX IF NOT EXISTS idx_business_profiles_domain_approved
  ON business_profiles (domain) WHERE status IN ('pending', 'approved');

CREATE TABLE IF NOT EXISTS business_email_verifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_business_email_verifications_profile ON business_email_verifications (profile_id, created_at DESC);

-- Topics a member is happy to get sponsored emails about. Empty = none.
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS marketing_topics TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS marketing_consent_at TIMESTAMPTZ;

-- "Request info" from a member to a business. The member chooses to share
-- their name, email and message; nothing else is passed on.
CREATE TABLE IF NOT EXISTS business_leads (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  business_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  member_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  message TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_business_leads_business ON business_leads (business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_business_leads_member ON business_leads (member_id, created_at DESC);

-- Every sponsored email sent, for billing and complaints.
CREATE TABLE IF NOT EXISTS sponsored_sends (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  business_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  topic TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  cta_url TEXT NOT NULL,
  recipients INT NOT NULL DEFAULT 0,
  delivered INT NOT NULL DEFAULT 0,
  sent_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sponsored_sends_business ON sponsored_sends (business_id, created_at DESC);
