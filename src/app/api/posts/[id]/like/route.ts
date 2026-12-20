export const dynamic = 'force-dynamic';

import { after, NextResponse } from 'next/server';
import { notify } from '@/lib/notifications';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { getPost, likePost, unlikePost } from '@/lib/db/posts';

async function setLike(id: string, liked: boolean) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const post = await getPost(id, auth.profile.id);
  if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

  if (liked) await likePost(id, auth.profile.id);
  else await unlikePost(id, auth.profile.id);

  // First like only (not a repeat tap), and never for liking your own post.
  if (liked && !post.is_liked && post.user_id !== auth.profile.id) {
    const who = auth.profile.full_name || 'A Jamii member';
    after(() =>
      notify(post.user_id, {
        category: 'posts',
        type: 'post_like',
        actorId: auth.profile.id,
        title: `${who} liked your post`,
        body: post.content.slice(0, 120),
        url: `/posts/${id}`,
      })
    );
  }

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
