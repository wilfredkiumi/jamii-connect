export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { listTopics, createTopic } from '@/lib/db/forums';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const categorySlug = searchParams.get('category_slug');
  const forumSlug = searchParams.get('forum_slug');

  if (!categorySlug || !forumSlug) {
    return NextResponse.json(
      { error: 'category_slug and forum_slug are required' },
      { status: 400 }
    );
  }

  const topics = await listTopics(categorySlug, forumSlug);
  return NextResponse.json(topics);
}

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const data = await request.json();
  const { category_slug, forum_slug, title, content } = data;

  if (!category_slug || !forum_slug || !title || !content) {
    return NextResponse.json(
      { error: 'category_slug, forum_slug, title, and content are required' },
      { status: 400 }
    );
  }

  const topic = await createTopic({
    category_slug,
    forum_slug,
    author_id: auth.profile.id,
    title: String(title).trim(),
    content: String(content).trim(),
  });

  return NextResponse.json(topic, { status: 201 });
}
