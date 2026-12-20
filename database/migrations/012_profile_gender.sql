-- Optional gender on member profiles. NULL means not shared.
-- Safe to run more than once. Run BEFORE deploying the code that reads it:
-- the member directory selects this column.

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS gender TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_gender_check') THEN
    ALTER TABLE profiles
      ADD CONSTRAINT profiles_gender_check
      CHECK (gender IS NULL OR gender IN ('woman', 'man', 'non_binary', 'self_described'));
  END IF;
END $$;

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS gender_description TEXT;
