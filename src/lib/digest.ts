import { getProfileById } from '@/lib/db/profiles';
import { markDigestSent, membersDueDigest, unreadSince, type DigestFrequency } from '@/lib/db/notifications';
import { getRecommendations } from '@/lib/recommendations';
import { sendEmail } from '@/lib/email/send';
import { appBase, digestEmail, type DigestItem } from '@/lib/email/templates';
import { unsubscribeUrl } from '@/lib/email/unsubscribe';
import { queryOne } from '@/lib/db';

export type DigestOutcome = 'sent' | 'skipped_empty' | 'skipped_no_email' | 'failed';

/**
 * Builds and sends one member's digest: unread activity plus the same
 * AI-picked people, events, jobs and conversations as their dashboard.
 * A daily digest with nothing new is skipped, so daily never means noise.
 */
export async function sendDigest(userId: string, frequency: DigestFrequency): Promise<DigestOutcome> {
  const profile = await getProfileById(userId);
  if (!profile?.email) return 'skipped_no_email';

  const last = await queryOne<{ last_digest_at: string | null }>(
    `SELECT last_digest_at FROM notification_preferences WHERE user_id = $1`,
    [userId]
  );
  const [recs, unread] = await Promise.all([getRecommendations(profile), unreadSince(userId, last?.last_digest_at ?? null)]);

  const base = appBase();
  const people: DigestItem[] = recs.people.slice(0, 3).map((p) => ({
    title: p.full_name || p.username || 'Jamii member',
    subtitle: [p.profession, p.location || p.country].filter(Boolean).join(' · ') || undefined,
    reason: p.reason || undefined,
    url: `${base}/profile/${p.id}`,
  }));
  const events: DigestItem[] = recs.events.slice(0, 3).map((e) => ({
    title: e.title,
    subtitle: `${new Date(e.start_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · ${e.is_virtual ? 'Online' : e.location ?? ''}`,
    reason: e.reason || undefined,
    url: `${base}/events/${e.id}`,
  }));
  const jobs: DigestItem[] = recs.jobs.slice(0, 3).map((j) => ({
    title: j.title,
    subtitle: `${j.company} · ${j.location}`,
    reason: j.reason || undefined,
    url: `${base}/jobs/${j.id}`,
  }));
  const topics: DigestItem[] = recs.topics.slice(0, 3).map((t) => ({
    title: t.title,
    subtitle: `${t.replies_count} ${t.replies_count === 1 ? 'reply' : 'replies'}`,
    reason: t.reason || undefined,
    url: `${base}${t.url}`,
  }));

  const total = people.length + events.length + jobs.length + topics.length;
  if (frequency === 'daily' && unread.length === 0 && total === 0) return 'skipped_empty';
  if (total === 0 && unread.length === 0) {
    // Weekly with nothing to show: still mark it so we don't retry all day.
    await markDigestSent(userId);
    return 'skipped_empty';
  }

  const intro =
    unread.length > 0
      ? `You have ${unread.length} new ${unread.length === 1 ? 'notification' : 'notifications'}, including “${unread[0].title}”. Here’s what else we picked for you this ${frequency === 'daily' ? 'morning' : 'week'}.`
      : `Here’s who and what we think you’ll want to see this ${frequency === 'daily' ? 'morning' : 'week'}.`;

  const unsub = unsubscribeUrl(userId);
  const mail = digestEmail({
    firstName: profile.full_name?.split(' ')[0] ?? '',
    intro,
    people,
    events,
    jobs,
    topics,
    unsubscribeUrl: unsub,
    frequency: frequency === 'daily' ? 'daily' : 'weekly',
  });
  const ok = await sendEmail({ to: profile.email, ...mail, unsubscribeUrl: unsub });
  if (!ok) return 'failed';
  await markDigestSent(userId);
  return 'sent';
}

/**
 * One cron run. Weekly digests go out on Mondays only; daily ones every day.
 * Stops before the function's time limit and picks up the rest next run.
 */
export async function runDigests(options: { now?: Date; budgetMs?: number } = {}) {
  const now = options.now ?? new Date();
  const deadline = Date.now() + (options.budgetMs ?? 240_000);
  const isMonday = now.getUTCDay() === 1;
  const counts: Record<DigestOutcome, number> = { sent: 0, skipped_empty: 0, skipped_no_email: 0, failed: 0 };

  const due = await membersDueDigest(500);
  for (const m of due) {
    if (Date.now() > deadline) break;
    if (m.frequency === 'weekly' && !isMonday) continue;
    try {
      counts[await sendDigest(m.id, m.frequency)]++;
    } catch (err) {
      console.error('[digest] failed for member', m.id, err);
      counts.failed++;
    }
  }
  return { due: due.length, ...counts };
}
