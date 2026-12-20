export const dynamic = 'force-dynamic';

import { after, NextRequest, NextResponse } from 'next/server';
import { notify } from '@/lib/notifications';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { claimInvitation } from '@/lib/db/invitations';

// Called after a new user signs up via an invite link. The invite code was
// carried through the signup flow (query param → localStorage → this call),
// and we attribute the referral by marking the invitation as claimed.
export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { code } = await request.json();
  if (typeof code !== 'string' || !code.trim()) {
    return NextResponse.json({ error: 'Missing code' }, { status: 400 });
  }

  const invitation = await claimInvitation(code.trim(), auth.profile.id, auth.profile.email);
  if (!invitation) {
    // Already claimed, expired, or never existed — not an error for the user.
    return NextResponse.json({ ok: false, reason: 'invalid_or_claimed' });
  }

  const who = auth.profile.full_name || 'Someone you invited';
  after(() =>
    notify(invitation.inviter_id, {
      category: 'invites',
      type: 'invite_joined',
      actorId: auth.profile.id,
      title: `${who} joined Join Jamii`,
      body: 'They signed up with your invite. Say hello and connect.',
      url: `/profile/${auth.profile.id}`,
    })
  );

  return NextResponse.json({ ok: true, invitation });
}
