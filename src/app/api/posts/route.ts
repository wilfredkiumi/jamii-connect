export const dynamic = 'force-dynamic';

import { pageLimit, pageOffset } from '@/lib/api/pagination';
import { firstIssue, parseBody, photoPostCreateSchema, postCreateSchema } from '@/lib/validation/schemas';
import { NextRequest, NextResponse } from 'next/server';
import { listPosts, createPost } from '@/lib/db/posts';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { MAX_POST_PHOTOS, MAX_SHARED_PHOTO_BYTES } from '@/lib/photo-limits';
import { deletePhotos, isJpeg, storePhoto } from '@/lib/photos';
import { flagForReview, refusal, screenContent } from '@/lib/ai/moderation';
import { requireTrusted } from '@/lib/trust/guard';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const auth = await getAuthenticatedUser();

  const posts = await listPosts({
    viewer_id: auth?.profile.id,
    limit: pageLimit(searchParams.get('limit')),
    offset: pageOffset(searchParams.get('offset')),
    user_id: searchParams.get('user_id') || undefined,
    q: searchParams.get('q') || searchParams.get('tag') || undefined,
  });

  return NextResponse.json(posts);
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** JSON for a text post, or a multipart form when there are photos. */
export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return fail('Unauthorized', 401);
  const limited = await requireTrusted(auth.profile, 'post');
  if (limited) return limited;

  if (request.headers.get('content-type')?.startsWith('multipart/form-data')) {
    return createPhotoPost(request, auth.profile.id);
  }

  const parsed = await parseBody(request, postCreateSchema);
  if (!parsed.ok) return fail(parsed.error, 400);
  const screen = await screenContent('post', parsed.data.content);
  const blocked = refusal(screen);
  if (blocked) return blocked;
  const post = await createPost({ ...parsed.data, user_id: auth.profile.id });
  await flagForReview(screen, 'post', post.id);
  return NextResponse.json(post, { status: 201 });
}

async function createPhotoPost(request: Request, userId: string) {
  // The allowance on top of the photos covers the text, tags and form headers.
  const limit = MAX_POST_PHOTOS * MAX_SHARED_PHOTO_BYTES + 64 * 1024;
  if (Number(request.headers.get('content-length')) > limit) return fail('Those photos are too large', 413);

  const form = await request.formData().catch(() => null);
  if (!form) return fail('Invalid form', 400);

  const files = form.getAll('photos');
  if (files.length === 0) return fail('Please choose a photo', 400);
  if (files.length > MAX_POST_PHOTOS) return fail(`You can add up to ${MAX_POST_PHOTOS} photos`, 400);

  const parsed = photoPostCreateSchema.safeParse({
    content: form.get('content') ?? '',
    tags: form.getAll('tags'),
  });
  if (!parsed.success) return fail(firstIssue(parsed.error), 400);

  const screen = await screenContent('photo post caption', parsed.data.content);
  const blocked = refusal(screen);
  if (blocked) return blocked;

  const photos: Uint8Array[] = [];
  for (const file of files) {
    if (typeof file === 'string') return fail('Please choose a photo', 400);
    if (file.size > MAX_SHARED_PHOTO_BYTES) return fail('Those photos are too large', 413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!isJpeg(bytes)) return fail('Please choose a photo', 415);
    photos.push(bytes);
  }

  // Wait for every upload, so that if one fails the others can be cleaned up.
  const uploads = await Promise.allSettled(photos.map(storePhoto));
  const urls = uploads.flatMap((u) => (u.status === 'fulfilled' ? [u.value] : []));
  const failed = uploads.find((u) => u.status === 'rejected');
  if (failed) {
    console.error('[photos] upload failed', { error: String(failed.reason) });
    await deletePhotos(urls);
    return fail('Photo uploads are not working right now. Please try again later.', 503);
  }

  try {
    const post = await createPost({ ...parsed.data, user_id: userId, photo_urls: urls });
    await flagForReview(screen, 'post', post.id);
    return NextResponse.json(post, { status: 201 });
  } catch (err) {
    await deletePhotos(urls);
    throw err;
  }
}
