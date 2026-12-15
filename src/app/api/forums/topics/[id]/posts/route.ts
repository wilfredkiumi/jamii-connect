export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createPost, getTopicById } from '@/lib/db/forums';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const topic = await getTopicById(id);
  if (!topic) return NextResponse.json({ error: 'Topic not found' }, { status: 404 });

  const data = await request.json();
  const content = typeof data.content === 'string' ? data.content.trim() : '';
  if (!content) {
    return NextResponse.json({ error: 'content is required' }, { status: 400 });
  }

  const post = await createPost({
    topic_id: id,
    author_id: auth.profile.id,
    content,
  });

  return NextResponse.json(post, { status: 201 });
}
