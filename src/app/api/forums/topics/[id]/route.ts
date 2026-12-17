export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { handleDelete } from '@/lib/api/content-routes';
import { getTopicById, incrementTopicViews, listPostsByTopic } from '@/lib/db/forums';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const topic = await getTopicById(id);
  if (!topic) return NextResponse.json({ error: 'Topic not found' }, { status: 404 });

  // Bump view count and return the topic with its posts.
  await incrementTopicViews(id);
  const posts = await listPostsByTopic(id);

  return NextResponse.json({ ...topic, views_count: topic.views_count + 1, posts });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleDelete('forum_topic', id);
}
