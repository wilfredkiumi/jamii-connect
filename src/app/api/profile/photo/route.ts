export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { updateProfile } from '@/lib/db/profiles';
import { MAX_PHOTO_BYTES, deletePhoto, isJpeg, storePhoto } from '@/lib/photos';

/** Replaces the signed-in member's photo. The body is the JPEG itself. */
export async function PUT(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const tooLarge = () => NextResponse.json({ error: 'That photo is too large' }, { status: 413 });
  if (Number(request.headers.get('content-length')) > MAX_PHOTO_BYTES) return tooLarge();
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_PHOTO_BYTES) return tooLarge();
  if (!isJpeg(bytes)) {
    return NextResponse.json({ error: 'Please choose a photo' }, { status: 415 });
  }

  let url: string;
  try {
    url = await storePhoto(bytes);
  } catch (err) {
    console.error('[photos] upload failed', { error: String(err) });
    return NextResponse.json(
      { error: 'Photo uploads are not working right now. Please try again later.' },
      { status: 503 }
    );
  }

  await updateProfile(auth.profile.cognito_sub, { avatar_url: url });
  await deletePhoto(auth.profile.avatar_url);
  return NextResponse.json({ avatar_url: url });
}

export async function DELETE() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await updateProfile(auth.profile.cognito_sub, { avatar_url: null });
  await deletePhoto(auth.profile.avatar_url);
  return NextResponse.json({ avatar_url: null });
}
