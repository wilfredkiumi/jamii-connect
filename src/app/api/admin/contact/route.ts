export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { listContactMessages, markContactHandled } from '@/lib/db/contact';
import { parseBody } from '@/lib/validation/schemas';

async function isAdmin() {
  const auth = await getAuthenticatedUser();
  return Boolean(auth?.profile.is_admin);
}

export async function GET(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const handled = request.nextUrl.searchParams.get('handled') === 'true';
  return NextResponse.json(await listContactMessages(handled));
}

export async function PATCH(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const parsed = await parseBody(request, z.object({ id: z.string().uuid() }));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  await markContactHandled(parsed.data.id);
  return NextResponse.json({ ok: true });
}
