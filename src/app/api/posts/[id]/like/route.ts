export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { getPost, likePost, unlikePost } from '@/lib/db/posts';

async function setLike(id: string, liked: boolean) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const post = await getPost(id, auth.profile.id);
  if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

  if (liked) await likePost(id, auth.profile.id);
  else await unlikePost(id, auth.profile.id);

  const updated = await getPost(id, auth.profile.id);
  return NextResponse.json({ liked, likes_count: updated?.likes_count ?? post.likes_count });
}

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return setLike(id, true);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return setLike(id, false);
}
