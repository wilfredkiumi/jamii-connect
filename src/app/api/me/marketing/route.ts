export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { getMarketingTopics, setMarketingTopics } from '@/lib/db/business';
import { MARKETING_TOPICS, TOPIC_IDS } from '@/lib/business/config';

/** Topics the member is happy to get sponsored emails about. Off by default. */
export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ topics: await getMarketingTopics(auth.profile.id), available: MARKETING_TOPICS });
}

export async function PUT(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const parsed = z.object({ topics: z.array(z.enum(TOPIC_IDS)).max(TOPIC_IDS.length) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Choose from the listed topics.' }, { status: 400 });
  const topics = await setMarketingTopics(auth.profile.id, [...new Set(parsed.data.topics)]);
  return NextResponse.json({ topics });
}
