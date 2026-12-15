-- Monetization columns: featured services, job board tiers, paid event tickets,
-- and Stripe payment tracking. All additions are additive (ADD COLUMN IF NOT
-- EXISTS) so the migration is idempotent and safe to re-run.

-- Featured services: paid placement at the top of /services.
ALTER TABLE services ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT FALSE;
ALTER TABLE services ADD COLUMN IF NOT EXISTS featured_until TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_services_featured ON services (is_featured, featured_until DESC)
  WHERE is_featured = TRUE;

-- Job board tiers: 'standard' (free, 30 days), 'featured' (paid, 60 days, top placement).
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS tier TEXT NOT NULL DEFAULT 'standard';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS featured_until TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_jobs_featured ON jobs (tier, featured_until DESC)
  WHERE tier = 'featured';

-- Account type on profiles: 'individual' (default) or 'business' (enables
-- paid promotion tools and Stripe Connect for payouts).
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS account_type TEXT NOT NULL DEFAULT 'individual';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;
CREATE INDEX IF NOT EXISTS idx_profiles_stripe_customer ON profiles (stripe_customer_id)
  WHERE stripe_customer_id IS NOT NULL;

-- Track Stripe Checkout sessions for paid event tickets, featured services,
-- and featured job posts. One table covers all three product types.
CREATE TABLE IF NOT EXISTS payments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  stripe_checkout_session_id TEXT UNIQUE NOT NULL,
  stripe_payment_intent_id TEXT,
  stripe_customer_id TEXT,
  profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL NOT NULL,
  product_type TEXT NOT NULL CHECK (product_type IN ('event_ticket','featured_service','featured_job')),
  reference_id UUID NOT NULL,            -- event_id, service_id, or job_id
  amount INTEGER NOT NULL,               -- in the smallest currency unit (pence/cents)
  currency TEXT NOT NULL DEFAULT 'gbp',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed','refunded')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_payments_profile ON payments (profile_id);
CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments (product_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments (status);

-- Paid event tickets: a ticket row is created when a Checkout Session is paid.
-- Reuses event_attendees for RSVP state; this table records the paid ticket
-- (quantity, Stripe payment reference) so admission can be verified at the door.
CREATE TABLE IF NOT EXISTS event_tickets (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  event_id UUID REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  payment_id UUID REFERENCES payments(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  amount_paid INTEGER NOT NULL,          -- smallest currency unit
  currency TEXT NOT NULL DEFAULT 'gbp',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, profile_id, payment_id)
);

CREATE INDEX IF NOT EXISTS idx_event_tickets_event ON event_tickets (event_id);
CREATE INDEX IF NOT EXISTS idx_event_tickets_profile ON event_tickets (profile_id);
