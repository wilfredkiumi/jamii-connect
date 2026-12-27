-- Shops that members suggest for the directory. An admin checks each one, and
-- approving it adds a row to directory_shops. See docs/SHOP_DIRECTORY.md.
--
-- Safe to run more than once. Run BEFORE deploying the code that reads it.

CREATE TABLE IF NOT EXISTS shop_suggestions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  street TEXT NOT NULL,
  town TEXT NOT NULL,
  postcode TEXT NOT NULL,
  country TEXT NOT NULL,
  phone TEXT,
  website TEXT,
  is_butcher BOOLEAN NOT NULL DEFAULT FALSE,
  note TEXT,                              -- what it sells, for the admin
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  review_note TEXT,
  shop_id UUID REFERENCES directory_shops(id) ON DELETE SET NULL,
  reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_shop_suggestions_status ON shop_suggestions (status, created_at);
CREATE INDEX IF NOT EXISTS idx_shop_suggestions_profile ON shop_suggestions (profile_id);
