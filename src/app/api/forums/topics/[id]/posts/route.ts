export const dynamic = 'force-dynamic';

import { parseBody, forumReplyCreateSchema } from '@/lib/validation/schemas';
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

  const parsed = await parseBody(request, forumReplyCreateSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const post = await createPost({
    topic_id: id,
    author_id: auth.profile.id,
    content: parsed.data.content,
  });

  return NextResponse.json(post, { status: 201 });
}
