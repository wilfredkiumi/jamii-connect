export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { UUID } from '@/lib/api/content-routes';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { getProfileById, updateProfile } from '@/lib/db/profiles';
import { deletePhoto } from '@/lib/photos';

/** Moderators only: removes another member's profile photo. Members use /api/profile/photo. */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!auth.profile.is_admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await params;
  const member = UUID.test(id) ? await getProfileById(id) : null;
  if (!member) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

  await updateProfile(member.cognito_sub, { avatar_url: null });
  await deletePhoto(member.avatar_url);
  return NextResponse.json({ deleted: true });
}
