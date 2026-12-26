export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { getNewsConsent, giveNewsConsent, NEWS_SOURCES, withdrawNewsConsent } from '@/lib/db/news';

/** Whether the member wants Join Jamii news and offers by email. Off by default. */
export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ subscribed: await getNewsConsent(auth.profile.id) });
}

const schema = z.object({ subscribed: z.boolean(), source: z.enum(NEWS_SOURCES) });

export async function PUT(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const { subscribed, source } = parsed.data;
  if (subscribed) await giveNewsConsent(auth.profile.id, source);
  else await withdrawNewsConsent(auth.profile.id);
  return NextResponse.json({ subscribed: await getNewsConsent(auth.profile.id) });
}
