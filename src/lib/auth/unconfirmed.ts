import {
  CognitoIdentityProviderClient,
  ListUsersCommand,
  ResendConfirmationCodeCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import { awsCredentialsProvider } from '@vercel/functions/oidc';

/**
 * People who signed up but never entered their email code exist only in
 * Cognito. The role needs cognito-idp:ListUsers on the user pool; resending a
 * code is a public call made with the app client ID.
 */
export interface UnconfirmedSignup {
  sub: string;
  username: string;
  email: string;
  firstName: string;
  createdAt: Date;
}

let client: CognitoIdentityProviderClient | null = null;

function cognito(): CognitoIdentityProviderClient {
  if (client) return client;
  const roleArn = process.env.EMAIL_ROLE_ARN || process.env.AWS_ROLE_ARN;
  if (!roleArn) throw new Error('No AWS role is configured');
  client = new CognitoIdentityProviderClient({
    // Pool IDs start with their region, e.g. eu-west-1_AbCdEf.
    region: process.env.NEXT_PUBLIC_USER_POOL_ID!.split('_')[0],
    credentials: awsCredentialsProvider({ roleArn }),
  });
  return client;
}

export async function listUnconfirmedSignups(): Promise<UnconfirmedSignup[]> {
  const found: UnconfirmedSignup[] = [];
  let token: string | undefined;
  do {
    const page = await cognito().send(
      new ListUsersCommand({
        UserPoolId: process.env.NEXT_PUBLIC_USER_POOL_ID,
        Filter: 'cognito:user_status = "UNCONFIRMED"',
        PaginationToken: token,
      })
    );
    for (const u of page.Users ?? []) {
      const attr = (name: string) => u.Attributes?.find((a) => a.Name === name)?.Value ?? '';
      if (!u.Username || !u.UserCreateDate || u.Enabled === false || !attr('sub') || !attr('email')) continue;
      found.push({
        sub: attr('sub'),
        username: u.Username,
        email: attr('email'),
        firstName: attr('given_name'),
        createdAt: u.UserCreateDate,
      });
    }
    token = page.PaginationToken;
  } while (token);
  return found;
}

/** Emails a fresh 24-hour code. False if they've confirmed in the meantime. */
export async function resendSignupCode(username: string): Promise<boolean> {
  try {
    await cognito().send(
      new ResendConfirmationCodeCommand({
        ClientId: process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID,
        Username: username,
      })
    );
    return true;
  } catch (err) {
    // Cognito's answer for a user who is already confirmed.
    if (err instanceof Error && err.name === 'InvalidParameterException') return false;
    throw err;
  }
}
