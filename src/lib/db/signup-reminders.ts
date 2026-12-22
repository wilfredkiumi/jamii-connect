import { query, queryOne } from './index';

export interface SentReminder {
  step: number;
  sentAt: Date;
}

/** The latest reminder each of these sign-ups has had. */
export async function lastReminders(subs: string[]): Promise<Map<string, SentReminder>> {
  if (subs.length === 0) return new Map();
  const rows = await query<{ cognito_sub: string; step: number; sent_at: string }>(
    `SELECT DISTINCT ON (cognito_sub) cognito_sub, step, sent_at
       FROM signup_reminders WHERE cognito_sub = ANY($1)
      ORDER BY cognito_sub, step DESC`,
    [subs]
  );
  return new Map(rows.map((r) => [r.cognito_sub, { step: r.step, sentAt: new Date(r.sent_at) }]));
}

/** Books a reminder before it's sent. False if another run already has it. */
export async function claimReminder(sub: string, step: number): Promise<boolean> {
  const row = await queryOne(
    `INSERT INTO signup_reminders (cognito_sub, step) VALUES ($1, $2)
     ON CONFLICT DO NOTHING RETURNING step`,
    [sub, step]
  );
  return row !== null;
}

/** Undoes a claim when the email didn't go, so the next run tries again. */
export async function releaseReminder(sub: string, step: number): Promise<void> {
  await query(`DELETE FROM signup_reminders WHERE cognito_sub = $1 AND step = $2`, [sub, step]);
}

export async function purgeOldReminders(): Promise<void> {
  await query(`DELETE FROM signup_reminders WHERE sent_at < NOW() - INTERVAL '30 days'`);
}
