import { query } from './index';

/** Registers a phone for the member, taking it over if someone else signed in on it before. */
export async function registerDevice(profileId: string, token: string, platform: 'ios' | 'android'): Promise<void> {
  await query(
    `INSERT INTO push_devices (profile_id, expo_token, platform)
     VALUES ($1, $2, $3)
     ON CONFLICT (expo_token) DO UPDATE
       SET profile_id = EXCLUDED.profile_id, platform = EXCLUDED.platform, last_seen_at = NOW()`,
    [profileId, token, platform]
  );
}

/** Forgets a phone, e.g. on sign-out. Only the member it belongs to can remove it. */
export async function unregisterDevice(profileId: string, token: string): Promise<void> {
  await query('DELETE FROM push_devices WHERE expo_token = $1 AND profile_id = $2', [token, profileId]);
}

export async function deviceTokens(profileId: string): Promise<string[]> {
  const rows = await query<{ expo_token: string }>('SELECT expo_token FROM push_devices WHERE profile_id = $1', [profileId]);
  return rows.map((r) => r.expo_token);
}

/** Drops tokens Expo says are no longer valid (app deleted, permission revoked). */
export async function removeTokens(tokens: string[]): Promise<void> {
  if (tokens.length === 0) return;
  await query('DELETE FROM push_devices WHERE expo_token = ANY($1::text[])', [tokens]);
}
