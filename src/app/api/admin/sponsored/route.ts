export const dynamic = 'force-dynamic';
export const maxDuration = 300;

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { countTopicAudience, getApprovedBusiness, listTopicAudience, recordSponsoredSend } from '@/lib/db/business';
import { TOPIC_IDS, topicLabel } from '@/lib/business/config';
import { emailEnabled, sendEmail } from '@/lib/email/send';
import { sponsoredEmail } from '@/lib/email/templates';
import { unsubscribeUrl } from '@/lib/email/unsubscribe';

const schema = z.object({
  business_id: z.string().uuid(),
  topic: z.enum(TOPIC_IDS),
  subject: z.string().trim().min(5).max(120),
  body: z.string().trim().min(20).max(4000),
  cta_url: z.string().trim().url().max(500).refine((u) => u.startsWith('https://'), 'Use an https link'),
  cta_label: z.string().trim().min(2).max(40).default('Find out more'),
  /** true: only count the audience. */
  dry_run: z.boolean().default(true),
});

/**
 * Admin-only: send a business's sponsored email to members who opted in to
 * the topic. Members' addresses never leave Join Jamii. Defaults to a dry run
 * that only counts the audience.
 */
export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!auth.profile.is_admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  const d = parsed.data;

  const business = await getApprovedBusiness(d.business_id);
  if (!business) return NextResponse.json({ error: 'That business isn’t approved.' }, { status: 400 });

  if (d.dry_run) return NextResponse.json({ dry_run: true, recipients: await countTopicAudience(d.topic) });
  if (!emailEnabled()) return NextResponse.json({ error: 'Email isn’t switched on.' }, { status: 503 });

  const audience = await listTopicAudience(d.topic);
  let delivered = 0;
  for (const member of audience) {
    const unsub = unsubscribeUrl(member.id, 'sponsored');
    const mail = sponsoredEmail({
      companyName: business.company_name,
      topicLabel: topicLabel(d.topic),
      subject: d.subject,
      body: d.body,
      ctaUrl: d.cta_url,
      ctaLabel: d.cta_label,
      unsubscribeUrl: unsub,
    });
    if (await sendEmail({ to: member.email, ...mail, unsubscribeUrl: unsub })) delivered++;
  }
  await recordSponsoredSend({
    business_id: d.business_id,
    topic: d.topic,
    subject: d.subject,
    body: d.body,
    cta_url: d.cta_url,
    recipients: audience.length,
    delivered,
    sent_by: auth.profile.id,
  });
  return NextResponse.json({ dry_run: false, recipients: audience.length, delivered });
}
