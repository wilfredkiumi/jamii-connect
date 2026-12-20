export const dynamic = 'force-dynamic';

import { pageLimit, pageOffset } from '@/lib/api/pagination';
import { NextRequest, NextResponse } from 'next/server';
import { listProfiles } from '@/lib/db/profiles';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';

/**
 * Member directory. Open to everyone, signed in or not, but it only ever lists
 * public profiles and only the public column projection (no email, phone or
 * account identifiers). Members who switch off "Public profile" never appear.
 *
 * Filters: `country` (lives in), `heritage` (country of origin), `mentor`, `q`.
 * Signed-in members get people who share their country of origin and country
 * of residence ranked first.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthenticatedUser();
  const { searchParams } = request.nextUrl;

  const profiles = await listProfiles({
    limit: pageLimit(searchParams.get('limit')),
    offset: pageOffset(searchParams.get('offset')),
    country: searchParams.get('country') || undefined,
    heritage: searchParams.get('heritage') || undefined,
    is_mentor: searchParams.get('mentor') === 'true' ? true : undefined,
    q: searchParams.get('q') || undefined,
    relevantTo: auth
      ? { country: auth.profile.country, heritage_countries: auth.profile.heritage_countries }
      : undefined,
  });

  return NextResponse.json(auth ? profiles.filter((p) => p.id !== auth.profile.id) : profiles);
}
