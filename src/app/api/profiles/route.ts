export const dynamic = 'force-dynamic';

import { pageLimit, pageOffset } from '@/lib/api/pagination';
import { NextRequest, NextResponse } from 'next/server';
import { listProfiles } from '@/lib/db/profiles';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';

/**
 * Member directory. Signed-in members only, public profiles only, and only the
 * public column projection (no email, phone or account identifiers).
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = request.nextUrl;

  const profiles = await listProfiles({
    limit: pageLimit(searchParams.get('limit')),
    offset: pageOffset(searchParams.get('offset')),
    country: searchParams.get('country') || undefined,
    is_mentor: searchParams.get('mentor') === 'true' ? true : undefined,
    q: searchParams.get('q') || undefined,
  });

  return NextResponse.json(profiles.filter((p) => p.id !== auth.profile.id));
}
