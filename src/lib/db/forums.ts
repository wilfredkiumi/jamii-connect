import { isUuid, query, queryOne } from './index';
import type {
  ForumTopic,
  ForumTopicWithAuthor,
  ForumPost,
  ForumPostWithAuthor,
  AuthorSummary,
} from '@/types/database';

const authorProjection = `json_build_object(
  'id', pr.id,
  'full_name', pr.full_name,
  'avatar_url', pr.avatar_url,
  'location', pr.location,
  'country', pr.country,
  'profession', pr.profession,
  'company', pr.company,
  'bio', pr.bio,
  'heritage_countries', pr.heritage_countries,
  'is_verified', pr.is_verified,
  'account_type', pr.account_type
)`;

export async function listTopics(
  categorySlug: string,
  forumSlug: string
): Promise<ForumTopicWithAuthor[]> {
  return query<ForumTopicWithAuthor>(
    `SELECT t.*, ${authorProjection} AS author
     FROM forum_topics t
     LEFT JOIN profiles pr ON t.author_id = pr.id
     WHERE t.category_slug = $1 AND t.forum_slug = $2
     ORDER BY t.created_at DESC`,
    [categorySlug, forumSlug]
  );
}

export async function getTopic(
  categorySlug: string,
  forumSlug: string,
  topicSlug: string
): Promise<ForumTopicWithAuthor | null> {
  return queryOne<ForumTopicWithAuthor>(
    `SELECT t.*, ${authorProjection} AS author
     FROM forum_topics t
     LEFT JOIN profiles pr ON t.author_id = pr.id
     WHERE t.category_slug = $1 AND t.forum_slug = $2 AND t.slug = $3`,
    [categorySlug, forumSlug, topicSlug]
  );
}

export async function getTopicById(id: string): Promise<ForumTopicWithAuthor | null> {
  if (!isUuid(id)) return null;
  return queryOne<ForumTopicWithAuthor>(
    `SELECT t.*, ${authorProjection} AS author
     FROM forum_topics t
     LEFT JOIN profiles pr ON t.author_id = pr.id
     WHERE t.id = $1`,
    [id]
  );
}

export async function incrementTopicViews(id: string): Promise<void> {
  await query('UPDATE forum_topics SET views_count = views_count + 1 WHERE id = $1', [id]);
}

export async function createTopic(data: {
  category_slug: string;
  forum_slug: string;
  author_id: string;
  title: string;
  content: string;
}): Promise<ForumTopic> {
  const slug = data.title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  // Ensure uniqueness within the forum.
  let uniqueSlug = slug;
  let suffix = 1;
  while (
    await queryOne<{ id: string }>(
      'SELECT id FROM forum_topics WHERE category_slug = $1 AND forum_slug = $2 AND slug = $3',
      [data.category_slug, data.forum_slug, uniqueSlug]
    )
  ) {
    uniqueSlug = `${slug}-${suffix++}`;
  }

  const rows = await query<ForumTopic>(
    `INSERT INTO forum_topics (category_slug, forum_slug, author_id, title, slug, content)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [data.category_slug, data.forum_slug, data.author_id, data.title, uniqueSlug, data.content]
  );
  return rows[0];
}

export async function listPostsByTopic(topicId: string): Promise<ForumPostWithAuthor[]> {
  return query<ForumPostWithAuthor>(
    `SELECT p.*, ${authorProjection} AS author
     FROM forum_posts p
     LEFT JOIN profiles pr ON p.author_id = pr.id
     WHERE p.topic_id = $1
     ORDER BY p.created_at ASC`,
    [topicId]
  );
}

export async function createPost(data: {
  topic_id: string;
  author_id: string;
  content: string;
}): Promise<ForumPost> {
  const rows = await query<ForumPost>(
    `INSERT INTO forum_posts (topic_id, author_id, content)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [data.topic_id, data.author_id, data.content]
  );
  return rows[0];
}

export type { ForumTopic, ForumTopicWithAuthor, ForumPost, ForumPostWithAuthor, AuthorSummary };

export interface ForumStats {
  category_slug: string;
  forum_slug: string;
  topics: number;
  posts: number;
  last_activity: string | null;
}

/** Topic and reply counts plus last activity for every forum, in one query. */
export async function listForumStats(): Promise<ForumStats[]> {
  return query<ForumStats>(
    `SELECT t.category_slug, t.forum_slug,
       COUNT(DISTINCT t.id)::int AS topics,
       (COUNT(DISTINCT t.id) + COUNT(p.id))::int AS posts,
       GREATEST(MAX(t.updated_at), MAX(p.created_at)) AS last_activity
     FROM forum_topics t
     LEFT JOIN forum_posts p ON p.topic_id = t.id
     GROUP BY t.category_slug, t.forum_slug`
  );
}
