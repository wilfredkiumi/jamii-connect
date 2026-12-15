export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getInvitationByCode } from '@/lib/db/invitations';

// Public lookup: given a code, return the inviter's display name so the
// invite landing page can say "You've been invited by …". No auth required.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  if (!code) return NextResponse.json({ error: 'Missing code' }, { status: 400 });

  const invitation = await getInvitationByCode(code);
  if (!invitation) return NextResponse.json({ error: 'Invalid or expired invite' }, { status: 404 });

  return NextResponse.json({
    code: invitation.code,
    inviter_name: invitation.inviter_name || invitation.inviter_username || 'a Jamii Connect member',
  });
}
