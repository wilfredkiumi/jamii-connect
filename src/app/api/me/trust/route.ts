export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { getTrustStatus, vouchesGivenThisWeek } from '@/lib/db/trust';
import { maskPhone } from '@/lib/trust/phone';
import { hasListingNumber, unlockHint } from '@/lib/trust/guard';
import { VOUCHES_PER_WEEK } from '@/lib/trust/config';
import { smsEnabled } from '@/lib/sms/send';

/** The signed-in member's trust status: what's unlocked and what's left to do. */
export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const p = auth.profile;
  const status = await getTrustStatus(p);
  const given = status.trusted ? await vouchesGivenThisWeek(p.id) : 0;
  return NextResponse.json({
    ...status,
    hint: status.trusted ? null : unlockHint(status),
    can_list: status.trusted && hasListingNumber(p),
    phone: p.phone_number ? maskPhone(p.phone_number) : null,
    phone_available: smsEnabled(),
    vouches_left: status.trusted ? (p.is_admin ? null : Math.max(0, VOUCHES_PER_WEEK - given)) : 0,
  });
}
