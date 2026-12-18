// Cognito Post Confirmation trigger for the Jamii user pool (jamii-connect-users-prod).
//
// 1. Tells joinjamii.com to create the member's profile straight away.
// 2. Sends the branded welcome email through SES.
//
// It never throws: a failure here must not block someone's sign-up. The app
// still creates the profile on first sign-in if step 1 fails.
//
// Environment: APP_URL, COGNITO_HOOK_SECRET, FROM_EMAIL (e.g. "Join Jamii <hello@joinjamii.com>"),
// optional REPLY_TO, WELCOME_EMAIL_ENABLED ("true" to send).
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { safeFirstName, welcomeEmail } from './welcome-email.mjs';

// Cognito gives the trigger 5 seconds in total: 2.5s for the profile call,
// 1.5s for SES, and headroom for cold start.
const ses = new SESv2Client({ requestHandler: { requestTimeout: 1500, connectionTimeout: 1000 }, maxAttempts: 1 });

export const handler = async (event) => {
  // Fires for password-reset confirmations too; only act on new sign-ups.
  if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') return event;

  const a = event.request?.userAttributes ?? {};
  const email = a.email;
  const firstName = safeFirstName(a.given_name);
  const name = (a.name || [a.given_name, a.family_name].filter(Boolean).join(' ')).trim();
  if (!email || !a.sub) return event;

  // Cognito retries a slow trigger, so only the call that actually created the
  // profile sends the email. That keeps retries from sending duplicates.
  const created = await createProfile({ sub: a.sub, email, name, emailVerified: a.email_verified === 'true' });
  if (created && process.env.WELCOME_EMAIL_ENABLED === 'true') await sendWelcome(email, firstName);

  return event;
};

/** Returns true only when this call created the profile. */
async function createProfile(payload) {
  try {
    const res = await fetch(`${process.env.APP_URL}/api/hooks/cognito`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-jamii-hook-secret': process.env.COGNITO_HOOK_SECRET,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2500),
    });
    const body = res.ok ? await res.json().catch(() => ({})) : {};
    console.log('[post-confirmation] profile hook', { status: res.status, created: body.created === true, sub: payload.sub });
    return body.created === true;
  } catch (err) {
    console.error('[post-confirmation] profile hook failed', { sub: payload.sub, error: String(err) });
    return false;
  }
}

async function sendWelcome(to, firstName) {
  const { subject, html, text } = welcomeEmail({ firstName, appUrl: process.env.APP_URL });
  try {
    await ses.send(
      new SendEmailCommand({
        FromEmailAddress: process.env.FROM_EMAIL,
        ReplyToAddresses: process.env.REPLY_TO ? [process.env.REPLY_TO] : undefined,
        Destination: { ToAddresses: [to] },
        Content: {
          Simple: {
            Subject: { Data: subject, Charset: 'UTF-8' },
            Body: { Html: { Data: html, Charset: 'UTF-8' }, Text: { Data: text, Charset: 'UTF-8' } },
          },
        },
      })
    );
    console.log('[post-confirmation] welcome email sent');
  } catch (err) {
    console.error('[post-confirmation] welcome email failed', { error: String(err) });
  }
}
