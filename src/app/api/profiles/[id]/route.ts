export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { UUID } from '@/lib/api/content-routes';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { listMemberPhotos } from '@/lib/db/photos';
import { getMemberProfile } from '@/lib/db/profiles';

/**
 * One member's page. Anyone can open a public profile, signed in or not.
 * Private profiles answer 404, the same as an id that does not exist, except
 * to their owner and to moderators. The photo gallery is for signed-in
 * members only, so signed-out visitors get an empty list.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthenticatedUser();

  const { id } = await params;
  const notFound = () => NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  if (!UUID.test(id)) return notFound();

  const member = await getMemberProfile(
    id,
    auth ? { id: auth.profile.id, is_admin: Boolean(auth.profile.is_admin) } : null
  );
  if (!member) return notFound();
  return NextResponse.json({ ...member, photos: auth ? await listMemberPhotos(id) : [] });
}
