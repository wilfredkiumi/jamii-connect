import Constants from 'expo-constants';

/** API origin. Defaults to production; set EXPO_PUBLIC_API_URL to test against a preview. */
export const API_URL: string =
  process.env.EXPO_PUBLIC_API_URL ?? (Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? 'https://joinjamii.com';

/** Jamii's own Cognito pool, shared with the website. */
export const USER_POOL_ID = process.env.EXPO_PUBLIC_USER_POOL_ID ?? 'eu-west-1_RpvflTstI';
/** The `jamii-mobile` app client (no secret, created 19 Dec 2026). Public: it ships in the app. */
export const USER_POOL_CLIENT_ID = process.env.EXPO_PUBLIC_USER_POOL_CLIENT_ID ?? '5lenr2q0232d0lu4r3aqi29v8o';

/** The `jamii-mobile` Sentry project. Not secret: it ships in the app. Set the variable to blank to turn reporting off. */
export const SENTRY_DSN =
  process.env.EXPO_PUBLIC_SENTRY_DSN ??
  'https://a235a502f839c6510c1a698f477ac5b8@o4512615745519616.ingest.de.sentry.io/4512646208159824';
