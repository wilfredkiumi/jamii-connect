export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { isUuid } from '@/lib/db';
import { blockMember, blockStatus, unblockMember } from '@/lib/db/blocks';

type Params = { params: Promise<{ id: string }> };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Whether the signed-in member has blocked this member. */
export async function GET(_request: Request, { params }: Params) {
  const auth = await getAuthenticatedUser();
  if (!auth) return fail('Unauthorized', 401);
  const { id } = await params;
  if (!isUuid(id)) return fail('Member not found.', 404);
  const status = await blockStatus(auth.profile.id, id);
  // Only say whether *you* blocked them; never reveal that they blocked you.
  return NextResponse.json({ blocked: status.blocked_by_me });
}

/** Block: hides each other's posts and profile and ends any connection. */
export async function POST(_request: Request, { params }: Params) {
  const auth = await getAuthenticatedUser();
  if (!auth) return fail('Unauthorized', 401);
  const { id } = await params;
  if (id === auth.profile.id) return fail('You can’t block yourself.', 400);
  const ok = await blockMember(auth.profile.id, id);
  if (!ok) return fail('Member not found.', 404);
  return NextResponse.json({ blocked: true });
}

export async function DELETE(_request: Request, { params }: Params) {
  const auth = await getAuthenticatedUser();
  if (!auth) return fail('Unauthorized', 401);
  const { id } = await params;
  await unblockMember(auth.profile.id, id);
  return NextResponse.json({ blocked: false });
}
