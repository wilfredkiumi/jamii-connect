import Constants from 'expo-constants';

/** API origin. Defaults to production; set EXPO_PUBLIC_API_URL to test against a preview. */
export const API_URL: string =
  process.env.EXPO_PUBLIC_API_URL ?? (Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? 'https://joinjamii.com';

/** Jamii's own Cognito pool, shared with the website. */
export const USER_POOL_ID = process.env.EXPO_PUBLIC_USER_POOL_ID ?? 'eu-west-1_RpvflTstI';
/** The `jamii-mobile` app client (no secret, created 19 Dec 2026). Public: it ships in the app. */
export const USER_POOL_CLIENT_ID = process.env.EXPO_PUBLIC_USER_POOL_CLIENT_ID ?? '5lenr2q0232d0lu4r3aqi29v8o';

/** Where error reports go. Not secret. Error reporting is off while this is blank. */
export const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN ?? '';
