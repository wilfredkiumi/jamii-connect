import { welcomeEmail } from './email.mjs';

/** Keep in step with TERMS_VERSION in src/lib/db/profiles.ts. */
export const TERMS_VERSION = '2026-12';

/**
 * Cognito PostConfirmation trigger.
 *
 * Cognito allows 5 seconds, retries on timeout, and shows any error to the
 * member as a failed verification even though their account is confirmed. So
 * this never throws: if it fails, the app still creates the profile at first
 * login (src/lib/auth/verify-token.ts).
 *
 * @param {{ query: (sql: string, params: unknown[]) => Promise<{ rows: any[] }>,
 *           sendEmail: (to: string, email: { subject: string, text: string, html: string }) => Promise<unknown> }} deps
 */
export function createHandler({ query, sendEmail }) {
  return async (event) => {
    // Also fires after a password reset, which is not a new member.
    if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') return event;

    const { sub, email, email_verified, given_name, family_name } = event.request.userAttributes;
    // Profiles are matched by email, so an unverified one must never reach the table.
    if (!sub || !email || email_verified !== 'true') return event;

    let created = false;
    try {
      const fullName = [given_name, family_name].filter(Boolean).join(' ').trim() || null;
      // Any conflict (same login, or an existing member's email) is left for the
      // app, which relinks returning members at login.
      const { rows } = await query(
        `INSERT INTO profiles (cognito_sub, email, full_name, terms_accepted_at, terms_version)
         SELECT $1, $2, $3, NOW(), $4
         WHERE NOT EXISTS (SELECT 1 FROM profiles WHERE LOWER(email) = LOWER($2))
         ON CONFLICT DO NOTHING
         RETURNING id`,
        [sub, email, fullName, TERMS_VERSION]
      );
      created = rows.length > 0;
      console.info('[post-confirmation] profile', { sub, created });
    } catch (err) {
      console.error('[post-confirmation] profile not created', { sub, error: err?.message });
    }

    // Only for a row this call inserted, so a Cognito retry cannot send it twice.
    if (created) {
      try {
        await sendEmail(email, welcomeEmail(given_name));
      } catch (err) {
        console.error('[post-confirmation] welcome email not sent', { sub, error: err?.message });
      }
    }
    return event;
  };
}
