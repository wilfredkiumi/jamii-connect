export const dynamic = 'force-dynamic';

import { parseBody, forumTopicCreateSchema } from '@/lib/validation/schemas';
import { NextRequest, NextResponse } from 'next/server';
import { listTopics, createTopic } from '@/lib/db/forums';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { flagForReview, refusal, screenContent } from '@/lib/ai/moderation';
import { requireForumAccess } from '@/lib/trust/guard';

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

  const parsed = await parseBody(request, forumTopicCreateSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const limited = await requireForumAccess(auth.profile, 'start forum topics', parsed.data);
  if (limited) return limited;
  const screen = await screenContent('forum topic', `${parsed.data.title}\n\n${parsed.data.content}`);
  const blocked = refusal(screen);
  if (blocked) return blocked;
  const topic = await createTopic({ ...parsed.data, author_id: auth.profile.id });
  await flagForReview(screen, 'forum_topic', topic.id);

  return NextResponse.json(topic, { status: 201 });
}
