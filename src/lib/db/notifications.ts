import { query, queryOne } from './index';

export const NOTIFICATION_CATEGORIES = ['connections', 'events', 'posts', 'forums', 'invites'] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number] | 'system';
export type DigestFrequency = 'daily' | 'weekly' | 'off';

export interface Notification {
  id: string;
  category: NotificationCategory;
  type: string;
  title: string;
  body: string | null;
  url: string | null;
  actor: { id: string; full_name: string | null; avatar_url: string | null } | null;
  read_at: string | null;
  created_at: string;
}

export interface NotificationPreferences {
  push: Record<string, boolean>;
  digest_frequency: DigestFrequency;
}

export const DEFAULT_PREFERENCES: NotificationPreferences = { push: {}, digest_frequency: 'weekly' };

export async function insertNotification(n: {
  user_id: string;
  category: NotificationCategory;
  type: string;
  title: string;
  body?: string | null;
  url?: string | null;
  actor_id?: string | null;
}): Promise<void> {
  await query(
    `INSERT INTO notifications (user_id, category, type, title, body, url, actor_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [n.user_id, n.category, n.type, n.title.slice(0, 200), n.body?.slice(0, 500) ?? null, n.url ?? null, n.actor_id ?? null]
  );
}

export async function listNotifications(userId: string, limit = 30, before?: string): Promise<Notification[]> {
  return query<Notification>(
    `SELECT n.id, n.category, n.type, n.title, n.body, n.url, n.read_at, n.created_at,
       CASE WHEN a.id IS NULL THEN NULL
            ELSE json_build_object('id', a.id, 'full_name', a.full_name, 'avatar_url', a.avatar_url) END AS actor
     FROM notifications n
     LEFT JOIN profiles a ON a.id = n.actor_id
     WHERE n.user_id = $1 AND ($3::timestamptz IS NULL OR n.created_at < $3)
     ORDER BY n.created_at DESC
     LIMIT $2`,
    [userId, Math.min(Math.max(limit, 1), 100), before ?? null]
  );
}

export async function unreadCount(userId: string): Promise<number> {
  const row = await queryOne<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM notifications WHERE user_id = $1 AND read_at IS NULL`,
    [userId]
  );
  return row?.n ?? 0;
}

/** Marks some (or, with no ids, all) of the member's notifications read. */
export async function markRead(userId: string, ids?: string[]): Promise<void> {
  if (ids && ids.length) {
    await query(
      `UPDATE notifications SET read_at = NOW() WHERE user_id = $1 AND id = ANY($2::uuid[]) AND read_at IS NULL`,
      [userId, ids]
    );
  } else {
    await query(`UPDATE notifications SET read_at = NOW() WHERE user_id = $1 AND read_at IS NULL`, [userId]);
  }
}

export async function getPreferences(userId: string): Promise<NotificationPreferences> {
  const row = await queryOne<NotificationPreferences>(
    `SELECT push, digest_frequency FROM notification_preferences WHERE user_id = $1`,
    [userId]
  );
  return row ?? DEFAULT_PREFERENCES;
}

export async function savePreferences(userId: string, prefs: NotificationPreferences): Promise<NotificationPreferences> {
  const row = await queryOne<NotificationPreferences>(
    `INSERT INTO notification_preferences (user_id, push, digest_frequency, updated_at)
     VALUES ($1, $2::jsonb, $3, NOW())
     ON CONFLICT (user_id) DO UPDATE
       SET push = EXCLUDED.push, digest_frequency = EXCLUDED.digest_frequency, updated_at = NOW()
     RETURNING push, digest_frequency`,
    [userId, JSON.stringify(prefs.push), prefs.digest_frequency]
  );
  return row ?? prefs;
}

export async function setDigestFrequency(userId: string, frequency: DigestFrequency): Promise<void> {
  await query(
    `INSERT INTO notification_preferences (user_id, digest_frequency, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (user_id) DO UPDATE SET digest_frequency = EXCLUDED.digest_frequency, updated_at = NOW()`,
    [userId, frequency]
  );
}

export function pushAllowed(prefs: NotificationPreferences, category: NotificationCategory): boolean {
  if (category === 'system') return true;
  return prefs.push[category] !== false;
}

/**
 * Members due a digest now: daily ones not sent in the last ~20 hours, weekly
 * ones not sent in the last ~6.5 days. Members with no preferences row get the
 * weekly default. Only members with an email and a finished sign-up.
 */
export async function membersDueDigest(limit = 200): Promise<Array<{ id: string; frequency: DigestFrequency }>> {
  return query<{ id: string; frequency: DigestFrequency }>(
    `SELECT p.id, COALESCE(np.digest_frequency, 'weekly') AS frequency
     FROM profiles p
     LEFT JOIN notification_preferences np ON np.user_id = p.id
     WHERE p.email IS NOT NULL
       AND COALESCE(np.digest_frequency, 'weekly') <> 'off'
       AND p.created_at < NOW() - INTERVAL '1 day'
       AND (
         np.last_digest_at IS NULL
         OR (COALESCE(np.digest_frequency, 'weekly') = 'daily'  AND np.last_digest_at < NOW() - INTERVAL '20 hours')
         OR (COALESCE(np.digest_frequency, 'weekly') = 'weekly' AND np.last_digest_at < NOW() - INTERVAL '6 days 12 hours')
       )
     ORDER BY np.last_digest_at NULLS FIRST
     LIMIT $1`,
    [limit]
  );
}

export async function markDigestSent(userId: string): Promise<void> {
  await query(
    `INSERT INTO notification_preferences (user_id, last_digest_at, updated_at)
     VALUES ($1, NOW(), NOW())
     ON CONFLICT (user_id) DO UPDATE SET last_digest_at = NOW()`,
    [userId]
  );
}

/** Unread activity since a time, for the digest's "what you missed" line. */
export async function unreadSince(userId: string, since: string | null): Promise<Notification[]> {
  return query<Notification>(
    `SELECT n.id, n.category, n.type, n.title, n.body, n.url, n.read_at, n.created_at, NULL AS actor
     FROM notifications n
     WHERE n.user_id = $1 AND n.read_at IS NULL AND ($2::timestamptz IS NULL OR n.created_at > $2)
     ORDER BY n.created_at DESC LIMIT 10`,
    [userId, since]
  );
}
