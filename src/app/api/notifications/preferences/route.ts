export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { getPreferences, NOTIFICATION_CATEGORIES, savePreferences } from '@/lib/db/notifications';

export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json(await getPreferences(auth.profile.id));
}

const schema = z.object({
  // Members send only the switches they've set; missing ones mean "on".
  push: z.partialRecord(z.enum(NOTIFICATION_CATEGORIES), z.boolean()),
  digest_frequency: z.enum(['daily', 'weekly', 'off']),
});

export async function PUT(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid preferences' }, { status: 400 });

  return NextResponse.json(await savePreferences(auth.profile.id, parsed.data));
}
