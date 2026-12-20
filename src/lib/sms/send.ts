import { PinpointSMSVoiceV2Client, SendTextMessageCommand } from '@aws-sdk/client-pinpoint-sms-voice-v2';
import { awsCredentialsProvider } from '@vercel/functions/oidc';

/**
 * Sends SMS through AWS End User Messaging (SMS and voice v2). Vercel assumes
 * an OIDC role, so no AWS keys are stored; the role needs
 * sms-voice:SendTextMessage. SMS_ORIGINATION_IDENTITY is a sender ID, phone
 * number or pool ARN; leave it unset to let AWS choose (UK numbers get the
 * account's default sender ID).
 */
let client: PinpointSMSVoiceV2Client | null = null;

function roleArn(): string | undefined {
  return process.env.SMS_ROLE_ARN || process.env.EMAIL_ROLE_ARN || process.env.AWS_ROLE_ARN;
}

export function smsEnabled(): boolean {
  return process.env.SMS_ENABLED === 'true' && Boolean(roleArn());
}

function sms(): PinpointSMSVoiceV2Client {
  if (client) return client;
  const arn = roleArn();
  if (!arn) throw new Error('SMS is not configured');
  client = new PinpointSMSVoiceV2Client({
    region: process.env.SMS_REGION || 'eu-west-2',
    credentials: awsCredentialsProvider({ roleArn: arn }),
  });
  return client;
}

export async function sendSms(to: string, body: string): Promise<boolean> {
  if (!smsEnabled()) return false;
  try {
    await sms().send(
      new SendTextMessageCommand({
        DestinationPhoneNumber: to,
        MessageBody: body,
        MessageType: 'TRANSACTIONAL',
        OriginationIdentity: process.env.SMS_ORIGINATION_IDENTITY || undefined,
        ConfigurationSetName: process.env.SMS_CONFIGURATION_SET || undefined,
        MaxPrice: process.env.SMS_MAX_PRICE || undefined,
      })
    );
    return true;
  } catch (error) {
    console.error('SMS not sent', error);
    return false;
  }
}
