export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getPost } from '@/lib/db/posts';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await getAuthenticatedUser();
  const post = await getPost(id, auth?.profile.id);
  if (!post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }
  return NextResponse.json(post);
}
