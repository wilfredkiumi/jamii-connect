-- Self-service listings: paid promotion for events, and pausing services.
-- Safe to run more than once. Run BEFORE deploying the code that reads it:
-- the events and services queries read the new columns.

-- 1. Events can be promoted (featured) until a set time. Promotion never runs
--    past the event's start, so the column is capped by the code that sets it.
ALTER TABLE events ADD COLUMN IF NOT EXISTS featured_until TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_events_featured ON events (featured_until DESC)
  WHERE featured_until IS NOT NULL;

-- 2. Members can pause a service listing without deleting it.
ALTER TABLE services ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
CREATE INDEX IF NOT EXISTS idx_services_active ON services (is_active, created_at DESC);

-- 3. Allow the new payment product.
ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_product_type_check;
ALTER TABLE payments ADD CONSTRAINT payments_product_type_check
  CHECK (product_type IN ('event_ticket','featured_service','featured_job','featured_event'));
