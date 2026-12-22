import { listUnconfirmedSignups, resendSignupCode, type UnconfirmedSignup } from '@/lib/auth/unconfirmed';
import {
  claimReminder,
  lastReminders,
  purgeOldReminders,
  releaseReminder,
  type SentReminder,
} from '@/lib/db/signup-reminders';
import { sendEmail } from '@/lib/email/send';
import { signupReminderEmail } from '@/lib/email/templates';

const HOUR = 3_600_000;

/** First reminder: the next morning, for anyone who signed up at least this long ago. */
const FIRST_AFTER = 12 * HOUR;
/** Second and last: three days after the first (less a little, as cron times drift). */
const SECOND_AFTER = 70 * HOUR;
/** Past this we leave people alone. */
const MAX_AGE = 14 * 24 * HOUR;
/** Earlier unconfirmed sign-ups were emailed by hand on 22 Dec 2026. */
const STARTS_AT = new Date('2026-12-22T00:00:00Z');
/**
 * Cognito's built-in sender allows about 50 emails a day, shared with new
 * sign-ups and password resets, so reminders may only use some of it.
 */
const MAX_PER_RUN = 20;

const DEFAULT_FROM = 'Wilfred from Join Jamii <wilfred@joinjamii.com>';

/** Which reminder is due now: 1, 2 or none. */
export function reminderDue(createdAt: Date, last: SentReminder | undefined, now: Date): 1 | 2 | null {
  const age = now.getTime() - createdAt.getTime();
  if (createdAt < STARTS_AT || age > MAX_AGE) return null;
  if (!last) return age >= FIRST_AFTER ? 1 : null;
  if (last.step === 1 && now.getTime() - last.sentAt.getTime() >= SECOND_AFTER) return 2;
  return null;
}

type Outcome = 'sent' | 'already_claimed' | 'already_confirmed' | 'failed';

async function remind(user: UnconfirmedSignup, step: 1 | 2): Promise<Outcome> {
  if (!(await claimReminder(user.sub, step))) return 'already_claimed';
  try {
    // The code goes first, so it's waiting when they read Wilfred's note.
    if (!(await resendSignupCode(user.username))) return 'already_confirmed';
    const from = process.env.FOUNDER_FROM_EMAIL || DEFAULT_FROM;
    const mail = signupReminderEmail({ firstName: user.firstName, last: step === 2 });
    if (await sendEmail({ to: user.email, from, ...mail })) return 'sent';
  } catch (err) {
    console.error('[signup-reminders] failed for', user.sub, err instanceof Error ? err.name : err);
  }
  await releaseReminder(user.sub, step);
  return 'failed';
}

/** One daily run. Stops when Cognito or SES starts refusing; the rest go tomorrow. */
export async function runSignupReminders(now = new Date()) {
  await purgeOldReminders();
  const users = await listUnconfirmedSignups();
  const last = await lastReminders(users.map((u) => u.sub));
  const due = users
    .map((user) => ({ user, step: reminderDue(user.createdAt, last.get(user.sub), now) }))
    .filter((d): d is { user: UnconfirmedSignup; step: 1 | 2 } => d.step !== null)
    .sort((a, b) => a.user.createdAt.getTime() - b.user.createdAt.getTime());

  const counts: Record<Outcome, number> = { sent: 0, already_claimed: 0, already_confirmed: 0, failed: 0 };
  for (const { user, step } of due.slice(0, MAX_PER_RUN)) {
    counts[await remind(user, step)]++;
    if (counts.failed >= 3) break;
  }
  return { unconfirmed: users.length, due: due.length, ...counts };
}
