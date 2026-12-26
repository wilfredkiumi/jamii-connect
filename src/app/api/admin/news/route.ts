export const dynamic = 'force-dynamic';
export const maxDuration = 300;

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { countNewsAudience, finishNewsSend, listNewsAudience, startNewsSend } from '@/lib/db/news';
import { emailEnabled, sendEmail } from '@/lib/email/send';
import { newsEmail } from '@/lib/email/templates';
import { unsubscribeUrl } from '@/lib/email/unsubscribe';

const schema = z.object({
  subject: z.string().trim().min(5, 'Add a subject of at least 5 characters').max(120),
  body: z.string().trim().min(20, 'Write a message of at least 20 characters').max(8000),
  cta_url: z.string().trim().url('Use a full https link').max(500).refine((u) => u.startsWith('https://'), 'Use an https link').nullable().default(null),
  cta_label: z.string().trim().min(2).max(40).nullable().default(null),
  /** test: only to the admin. send: to every member who said yes. */
  mode: z.enum(['test', 'send']),
});

async function admin() {
  const auth = await getAuthenticatedUser();
  return auth?.profile.is_admin ? auth.profile : null;
}

/** How many members said yes to news and offers. */
export async function GET() {
  if (!(await admin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  return NextResponse.json({ recipients: await countNewsAudience() });
}

/** Admin-only: email Join Jamii news to the members who said yes to it, and nobody else. */
export async function POST(request: Request) {
  const me = await admin();
  if (!me) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  const d = parsed.data;
  if (!emailEnabled()) return NextResponse.json({ error: 'Email isn’t switched on.' }, { status: 503 });

  const send = (to: { id: string; email: string }, subject = d.subject) => {
    const unsub = unsubscribeUrl(to.id, 'news');
    const mail = newsEmail({ subject, body: d.body, ctaUrl: d.cta_url, ctaLabel: d.cta_label, unsubscribeUrl: unsub });
    return sendEmail({ to: to.email, ...mail, unsubscribeUrl: unsub });
  };

  if (d.mode === 'test') {
    const ok = await send({ id: me.id, email: me.email }, `[Test] ${d.subject}`);
    return ok
      ? NextResponse.json({ recipients: 1, delivered: 1 })
      : NextResponse.json({ error: 'The test email couldn’t be sent.' }, { status: 502 });
  }

  const audience = await listNewsAudience();
  if (audience.length === 0) return NextResponse.json({ error: 'Nobody has said yes to news emails yet.' }, { status: 400 });
  const id = await startNewsSend(d, audience.length, me.id);
  if (!id) return NextResponse.json({ error: 'An email with this subject has already gone out today.' }, { status: 409 });

  let delivered = 0;
  for (const member of audience) if (await send(member)) delivered++;
  await finishNewsSend(id, delivered);
  return NextResponse.json({ recipients: audience.length, delivered });
}
