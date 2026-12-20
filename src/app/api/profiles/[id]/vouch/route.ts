export const dynamic = 'force-dynamic';

import { after, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { isUuid } from '@/lib/db';
import { getTrustStatus, getTrustStatusById, hasVouched, vouchFor } from '@/lib/db/trust';
import { notify } from '@/lib/notifications';

const ERRORS = {
  self: [400, 'You can’t vouch for yourself.'],
  not_trusted: [403, 'You can vouch for others once your own account is unlocked.'],
  weekly_limit: [429, 'You’ve used this week’s vouches. You can vouch for more people next week.'],
  not_found: [404, 'Member not found.'],
} as const;

/** Whether the signed-in member can vouch for this member. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Member not found.' }, { status: 404 });

  const [member, mine, already] = await Promise.all([
    getTrustStatusById(id),
    getTrustStatus(auth.profile),
    hasVouched(auth.profile.id, id),
  ]);
  if (!member) return NextResponse.json({ error: 'Member not found.' }, { status: 404 });
  return NextResponse.json({
    member_limited: !member.trusted,
    vouched: member.vouched,
    vouched_by_me: already,
    can_vouch: mine.trusted && id !== auth.profile.id && !already,
  });
}

/** "I know this person and they're part of the community." */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Member not found.' }, { status: 404 });

  const result = await vouchFor(auth.profile, id, 'manual');
  if (!result.ok) {
    const [status, error] = ERRORS[result.reason];
    return NextResponse.json({ error, reason: result.reason }, { status });
  }
  if (result.first) {
    const who = auth.profile.full_name || 'A Join Jamii member';
    after(() =>
      notify(id, {
        category: 'system',
        type: 'vouched',
        actorId: auth.profile.id,
        title: `${who} vouched for you`,
        body: 'A vouch unlocks posting, listings and notes with connection requests.',
        url: '/dashboard',
      })
    );
  }
  return NextResponse.json({ ok: true });
}
