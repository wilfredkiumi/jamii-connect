export const dynamic = 'force-dynamic';

import { after, NextRequest, NextResponse } from 'next/server';
import { notify } from '@/lib/notifications';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { claimInvitation } from '@/lib/db/invitations';
import { getProfileById } from '@/lib/db/profiles';
import { vouchFor } from '@/lib/db/trust';

/** Only fresh sign-ups are vouched for by the invite they joined through. */
const AUTO_VOUCH_WINDOW_MS = 2 * 24 * 60 * 60 * 1000;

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

  // Joining through a member's invite counts as their vouch, if they're
  // trusted and haven't used up this week's vouches. Otherwise the new member
  // stays limited until someone vouches for them.
  let vouched = false;
  if (Date.now() - new Date(auth.profile.created_at).getTime() < AUTO_VOUCH_WINDOW_MS) {
    const inviter = await getProfileById(invitation.inviter_id);
    if (inviter) {
      const source = invitation.note?.startsWith('link:') ? 'invite_link' : 'invite_email';
      const result = await vouchFor(inviter, auth.profile.id, source);
      vouched = result.ok;
    }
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

  return NextResponse.json({ ok: true, invitation, vouched });
}
