import { query, queryOne } from './index';

/** Where a member said yes, kept as part of the consent record. */
export const NEWS_SOURCES = ['signup_web', 'signup_app', 'settings_web', 'settings_app'] as const;
export type NewsSource = (typeof NEWS_SOURCES)[number];

/** Whether the member agreed to news and offers from Join Jamii by email. */
export async function getNewsConsent(userId: string): Promise<boolean> {
  const row = await queryOne<{ on: boolean }>(
    `SELECT news_consent_at IS NOT NULL AS on FROM notification_preferences WHERE user_id = $1`,
    [userId]
  );
  return row?.on ?? false;
}

/**
 * Records a yes with its time and place. A repeated yes keeps the first record.
 * A yes carried over from sign-up arrives late (at first sign-in on that
 * device), so it never undoes an unsubscribe that came after it.
 */
export async function giveNewsConsent(userId: string, source: NewsSource): Promise<void> {
  await query(
    `INSERT INTO notification_preferences (user_id, news_consent_at, news_consent_source, updated_at)
     VALUES ($1, NOW(), $2, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       news_consent_at = NOW(),
       news_consent_source = EXCLUDED.news_consent_source,
       updated_at = NOW()
     WHERE notification_preferences.news_consent_at IS NULL
       AND (EXCLUDED.news_consent_source NOT LIKE 'signup%' OR notification_preferences.news_withdrawn_at IS NULL)`,
    [userId, source]
  );
}

export async function withdrawNewsConsent(userId: string): Promise<void> {
  await query(
    `UPDATE notification_preferences SET news_consent_at = NULL, news_withdrawn_at = NOW(), updated_at = NOW()
     WHERE user_id = $1 AND news_consent_at IS NOT NULL`,
    [userId]
  );
}

export async function countNewsAudience(): Promise<number> {
  const row = await queryOne<{ n: number }>(
    `SELECT COUNT(*)::int AS n
     FROM notification_preferences np JOIN profiles p ON p.id = np.user_id
     WHERE np.news_consent_at IS NOT NULL AND p.email IS NOT NULL`
  );
  return row?.n ?? 0;
}

export async function listNewsAudience(): Promise<{ id: string; email: string }[]> {
  return query(
    `SELECT p.id, p.email
     FROM notification_preferences np JOIN profiles p ON p.id = np.user_id
     WHERE np.news_consent_at IS NOT NULL AND p.email IS NOT NULL
     ORDER BY p.id`
  );
}

export interface NewsEmail {
  subject: string;
  body: string;
  cta_url: string | null;
  cta_label: string | null;
}

/**
 * Logs a send before the first email goes out. Returns null when the same
 * subject already went out today, so a double click or a retry after a timeout
 * can't email everyone twice (a unique index enforces it).
 */
export async function startNewsSend(mail: NewsEmail, recipients: number, sentBy: string): Promise<string | null> {
  const row = await queryOne<{ id: string }>(
    `INSERT INTO news_sends (subject, body, cta_url, cta_label, recipients, sent_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT DO NOTHING
     RETURNING id`,
    [mail.subject, mail.body, mail.cta_url, mail.cta_label, recipients, sentBy]
  );
  return row?.id ?? null;
}

export async function finishNewsSend(id: string, delivered: number): Promise<void> {
  await query(`UPDATE news_sends SET delivered = $2, finished_at = NOW() WHERE id = $1`, [id, delivered]);
}
