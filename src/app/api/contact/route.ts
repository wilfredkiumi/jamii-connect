export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { contactSchema, parseBody } from '@/lib/validation/schemas';
import { recentContactCount, saveContactMessage } from '@/lib/db/contact';

const MAX_PER_HOUR = 5;

/**
 * Contact form. Messages are stored in contact_messages and shown to
 * moderators at /admin/messages. A hidden "website" field
 * catches simple bots: real visitors never fill it.
 */
export async function POST(request: Request) {
  const raw = await request.clone().json().catch(() => null);
  if (raw && typeof raw.website === 'string' && raw.website.trim() !== '') {
    return NextResponse.json({ ok: true }); // honeypot: pretend success
  }

  const parsed = await parseBody(request, contactSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  if ((await recentContactCount(parsed.data.email)) >= MAX_PER_HOUR) {
    return NextResponse.json(
      { error: 'You have sent several messages recently. Please try again later.' },
      { status: 429 }
    );
  }

  await saveContactMessage(parsed.data);
  return NextResponse.json({ ok: true });
}
