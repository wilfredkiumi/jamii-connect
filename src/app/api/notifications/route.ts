export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { listNotifications, markRead, unreadCount } from '@/lib/db/notifications';

/** The member's in-app inbox, newest first, with the unread count for the bell. */
export async function GET(request: NextRequest) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const sp = request.nextUrl.searchParams;
  const limit = Number(sp.get('limit') || 30);
  const before = sp.get('before');
  const beforeOk = before && !Number.isNaN(Date.parse(before)) ? before : undefined;
  if (sp.get('count_only') === '1') {
    return NextResponse.json({ unread: await unreadCount(auth.profile.id) });
  }

  const [items, unread] = await Promise.all([
    listNotifications(auth.profile.id, Number.isFinite(limit) ? limit : 30, beforeOk),
    unreadCount(auth.profile.id),
  ]);
  return NextResponse.json({ items, unread });
}

const markSchema = z.object({ ids: z.array(z.string().uuid()).max(100).optional() });

/** Marks the given notifications read, or all of them when no ids are sent. */
export async function PATCH(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = markSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });

  await markRead(auth.profile.id, parsed.data.ids);
  return NextResponse.json({ unread: await unreadCount(auth.profile.id) });
}
