-- Log of reminder emails to people who signed up but never confirmed their
-- email address. They have no profiles row yet, so this is keyed by Cognito
-- sub. It holds no email addresses, and rows are purged after 30 days.
--
-- Safe to run more than once. Run BEFORE setting SIGNUP_REMINDERS_ENABLED.

CREATE TABLE IF NOT EXISTS signup_reminders (
  cognito_sub TEXT NOT NULL,
  step SMALLINT NOT NULL,                 -- 1 = first reminder, 2 = last
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (cognito_sub, step)
);
