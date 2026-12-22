import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { awsCredentialsProvider } from '@vercel/functions/oidc';

/**
 * Sends mail through SES (joinjamii.com is verified in eu-west-1 and out of
 * the sandbox). Vercel assumes an OIDC role, so no AWS keys are stored; the
 * role needs ses:SendEmail on the joinjamii.com identity.
 */
let client: SESv2Client | null = null;

export function emailEnabled(): boolean {
  return Boolean((process.env.EMAIL_ROLE_ARN || process.env.AWS_ROLE_ARN) && process.env.FROM_EMAIL);
}

function ses(): SESv2Client {
  if (client) return client;
  const roleArn = process.env.EMAIL_ROLE_ARN || process.env.AWS_ROLE_ARN;
  if (!roleArn) throw new Error('Email is not configured');
  client = new SESv2Client({
    region: process.env.SES_REGION || 'eu-west-1',
    credentials: awsCredentialsProvider({ roleArn }),
  });
  return client;
}

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Defaults to FROM_EMAIL. Must be on joinjamii.com. */
  from?: string;
  replyTo?: string;
  /** Adds List-Unsubscribe headers (for digests and other bulk mail). */
  unsubscribeUrl?: string;
}

export async function sendEmail(mail: OutgoingEmail): Promise<boolean> {
  if (!emailEnabled()) return false;
  try {
    await ses().send(
      new SendEmailCommand({
        FromEmailAddress: mail.from ?? process.env.FROM_EMAIL,
        ReplyToAddresses: mail.replyTo ? [mail.replyTo] : undefined,
        Destination: { ToAddresses: [mail.to] },
        Content: {
          Simple: {
            Subject: { Data: mail.subject, Charset: 'UTF-8' },
            Body: {
              Html: { Data: mail.html, Charset: 'UTF-8' },
              Text: { Data: mail.text, Charset: 'UTF-8' },
            },
            Headers: mail.unsubscribeUrl
              ? [
                  { Name: 'List-Unsubscribe', Value: `<${mail.unsubscribeUrl}>` },
                  { Name: 'List-Unsubscribe-Post', Value: 'List-Unsubscribe=One-Click' },
                ]
              : undefined,
          },
        },
      })
    );
    return true;
  } catch (err) {
    console.error('[email] SES send failed:', err instanceof Error ? err.message : err);
    return false;
  }
}
