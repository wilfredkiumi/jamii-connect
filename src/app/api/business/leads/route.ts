export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { listLeads } from '@/lib/db/business';

/** Enquiries members sent to the signed-in business. */
export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (auth.profile.account_type !== 'business') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  return NextResponse.json({ leads: await listLeads(auth.profile.id) });
}
