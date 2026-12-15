export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { getOrCreateInvitation, listInvitationsByInviter, getInviterStats } from '@/lib/db/invitations';

export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [invitations, stats] = await Promise.all([
    listInvitationsByInviter(auth.profile.id),
    getInviterStats(auth.profile.id),
  ]);

  return NextResponse.json({ invitations, stats });
}

export async function POST() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const invitation = await getOrCreateInvitation(auth.profile.id);
  return NextResponse.json({ invitation });
}
