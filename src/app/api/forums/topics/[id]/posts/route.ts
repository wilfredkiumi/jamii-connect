export const dynamic = 'force-dynamic';

import { parseBody, forumReplyCreateSchema } from '@/lib/validation/schemas';
import { after, NextRequest, NextResponse } from 'next/server';
import { notify } from '@/lib/notifications';
import { createPost, getTopicById } from '@/lib/db/forums';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { flagForReview, refusal, screenContent } from '@/lib/ai/moderation';
import { requireForumAccess } from '@/lib/trust/guard';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const topic = await getTopicById(id);
  if (!topic) return NextResponse.json({ error: 'Topic not found' }, { status: 404 });
  const limited = await requireForumAccess(auth.profile, 'reply in the forums', topic);
  if (limited) return limited;

  const parsed = await parseBody(request, forumReplyCreateSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const screen = await screenContent('forum reply', parsed.data.content);
  const blocked = refusal(screen);
  if (blocked) return blocked;
  const post = await createPost({
    topic_id: id,
    author_id: auth.profile.id,
    content: parsed.data.content,
  });

  await flagForReview(screen, 'forum_post', post.id);

  if (topic.author_id && topic.author_id !== auth.profile.id) {
    const who = auth.profile.full_name || 'A Jamii member';
    const authorId = topic.author_id;
    after(() =>
      notify(authorId, {
        category: 'forums',
        type: 'forum_reply',
        actorId: auth.profile.id,
        title: `${who} replied to “${topic.title.slice(0, 60)}”`,
        body: parsed.data.content.slice(0, 120),
        url: `/forums/${topic.category_slug}/${topic.forum_slug}/${topic.slug}`,
      })
    );
  }

  return NextResponse.json(post, { status: 201 });
}
