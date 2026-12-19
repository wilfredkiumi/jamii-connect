import Constants from 'expo-constants';

/** API origin. Defaults to production; set EXPO_PUBLIC_API_URL to test against a preview. */
export const API_URL: string =
  process.env.EXPO_PUBLIC_API_URL ?? (Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? 'https://joinjamii.com';

/** Jamii's own Cognito pool, shared with the website. */
export const USER_POOL_ID = process.env.EXPO_PUBLIC_USER_POOL_ID ?? 'eu-west-1_RpvflTstI';
/** The mobile app client (no secret). Created separately from the website's client. */
export const USER_POOL_CLIENT_ID = process.env.EXPO_PUBLIC_USER_POOL_CLIENT_ID ?? '';
