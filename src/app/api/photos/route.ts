export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { addGalleryPhoto, countGalleryPhotos } from '@/lib/db/photos';
import { MAX_GALLERY_PHOTOS, MAX_SHARED_PHOTO_BYTES } from '@/lib/photo-limits';
import { deletePhoto, isJpeg, storePhoto } from '@/lib/photos';

/** Adds one photo to the signed-in member's gallery. The body is the JPEG itself. */
export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const tooLarge = () => NextResponse.json({ error: 'That photo is too large' }, { status: 413 });
  if (Number(request.headers.get('content-length')) > MAX_SHARED_PHOTO_BYTES) return tooLarge();
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_SHARED_PHOTO_BYTES) return tooLarge();
  if (!isJpeg(bytes)) return NextResponse.json({ error: 'Please choose a photo' }, { status: 415 });

  const full = () =>
    NextResponse.json(
      { error: `You can have up to ${MAX_GALLERY_PHOTOS} photos. Delete one to add another.` },
      { status: 409 }
    );
  if ((await countGalleryPhotos(auth.profile.id)) >= MAX_GALLERY_PHOTOS) return full();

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

  try {
    const photo = await addGalleryPhoto(auth.profile.id, url);
    if (photo) return NextResponse.json(photo, { status: 201 });
  } catch (err) {
    await deletePhoto(url);
    throw err;
  }
  await deletePhoto(url);
  return full();
}
