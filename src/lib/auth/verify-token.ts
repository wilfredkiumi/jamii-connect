import { cookies, headers } from 'next/headers';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth/server';
import { createServerRunner } from '@aws-amplify/adapter-nextjs';
import {
  getProfileBySub,
  createProfile,
  relinkProfileByEmail,
  type Profile,
} from '@/lib/db/profiles';
import { recordSignupCountry } from '@/lib/db/trust';
import { geoPolicy, isHomeCountry } from '@/lib/trust/config';

const { runWithAmplifyServerContext } = createServerRunner({
  config: {
    Auth: {
      Cognito: {
        userPoolId: process.env.NEXT_PUBLIC_USER_POOL_ID!,
        userPoolClientId: process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID!,
        identityPoolId: process.env.NEXT_PUBLIC_IDENTITY_POOL_ID!,
      },
    },
  },
});

export interface AuthenticatedUser {
  cognitoSub: string;
  profile: Profile;
}

type IdClaims = Record<string, unknown>;

// App clients whose ID tokens the API accepts as a Bearer token: the website's
// client and the mobile app's. Built lazily so builds without auth env work.
let bearerVerifier: ReturnType<typeof CognitoJwtVerifier.create> | null = null;
function getBearerVerifier() {
  if (bearerVerifier) return bearerVerifier;
  const clientIds = [
    process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID,
    process.env.MOBILE_USER_POOL_CLIENT_ID,
  ].filter((id): id is string => Boolean(id));
  bearerVerifier = CognitoJwtVerifier.create({
    userPoolId: process.env.NEXT_PUBLIC_USER_POOL_ID!,
    tokenUse: 'id',
    clientId: clientIds,
  });
  return bearerVerifier;
}

/**
 * The mobile app sends `Authorization: Bearer <Cognito ID token>` instead of
 * cookies. Returns its verified claims, null when there is no Bearer header,
 * or 'invalid' when one is present but fails verification.
 */
async function claimsFromBearer(): Promise<IdClaims | null | 'invalid'> {
  const header = (await headers()).get('authorization');
  if (!header?.toLowerCase().startsWith('bearer ')) return null;
  try {
    return (await getBearerVerifier().verify(header.slice(7).trim())) as IdClaims;
  } catch {
    return 'invalid';
  }
}

/**
 * Resolves the caller's Cognito identity (a Bearer ID token from the mobile
 * app, or the website's session cookies) and maps it to the Postgres profile
 * row, creating that row on first sign-in.
 *
 * Returns null only when the caller is genuinely unauthenticated. Infrastructure
 * failures (database down, misconfigured pool) are rethrown so they surface as
 * 500s rather than being disguised as 401s.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const bearer = await claimsFromBearer();
  if (bearer === 'invalid') return null;
  if (bearer) {
    const cognitoSub = typeof bearer.sub === 'string' ? bearer.sub : '';
    if (!cognitoSub) return null;
    const existing = await getProfileBySub(cognitoSub);
    if (existing) return { cognitoSub, profile: existing };
    return createProfileFromClaims(cognitoSub, bearer);
  }

  // `cookies` is passed as the function itself — the Amplify adapter awaits it.
  const nextServerContext = { cookies };

  let cognitoSub: string;
  try {
    const currentUser = await runWithAmplifyServerContext({
      nextServerContext,
      operation: (contextSpec) => getCurrentUser(contextSpec),
    });
    if (!currentUser?.userId) return null;
    cognitoSub = currentUser.userId;
  } catch {
    // No valid session cookie — an unauthenticated caller, not an error.
    return null;
  }

  const existing = await getProfileBySub(cognitoSub);
  if (existing) return { cognitoSub, profile: existing };

  const session = await runWithAmplifyServerContext({
    nextServerContext,
    operation: (contextSpec) => fetchAuthSession(contextSpec),
  });
  return createProfileFromClaims(cognitoSub, session.tokens?.idToken?.payload ?? {});
}

async function createProfileFromClaims(
  cognitoSub: string,
  claims: IdClaims
): Promise<AuthenticatedUser | null> {
  const email = typeof claims.email === 'string' ? claims.email : '';
  const name =
    typeof claims.name === 'string'
      ? claims.name
      : [claims.given_name, claims.family_name].filter((v) => typeof v === 'string').join(' ').trim();

  if (!email) return null;

  // A member whose profile was created under the previous user pool signs up
  // again in the new one: same verified email, new `sub`. Reattach the profile
  // instead of failing on the unique email constraint.
  const emailVerified = claims.email_verified === true || claims.email_verified === 'true';
  if (emailVerified) {
    const relinked = await relinkProfileByEmail(email, cognitoSub);
    if (relinked) return { cognitoSub, profile: relinked };
  }

  const profile = await createProfile({
    cognito_sub: cognitoSub,
    email,
    full_name: name || undefined,
  });

  await noteSignupCountry(profile);
  return { cognitoSub, profile };
}

/**
 * Stores the country of the IP a new member signed up from (Vercel sets
 * x-vercel-ip-country). From a home country it's a soft signal: unless the
 * country check is off, they'll need a vouch to be unlocked. Never blocks the
 * sign-in itself.
 */
async function noteSignupCountry(profile: Profile) {
  try {
    const country = (await headers()).get('x-vercel-ip-country')?.toUpperCase() || null;
    const flag = geoPolicy() !== 'off' && isHomeCountry(country);
    if (!country && !flag) return;
    await recordSignupCountry(profile.id, country, flag);
    profile.signup_country = profile.signup_country ?? country;
    profile.needs_vouch = Boolean(profile.needs_vouch) || flag;
  } catch (error) {
    console.error('[auth] signup country not recorded', error);
  }
}
