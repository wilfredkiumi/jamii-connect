import { notBlocked } from './blocks';
import pool, { isUuid, query, queryOne } from './index';
import type { Post, PostWithAuthor } from '@/types/database';

export type { Post, PostWithAuthor };

const POST_PHOTOS = `COALESCE((
        SELECT json_agg(json_build_object('id', ph.id, 'url', ph.url, 'post_id', ph.post_id) ORDER BY ph.position)
        FROM photos ph WHERE ph.post_id = p.id
      ), '[]'::json) AS photos`;

export async function getPost(id: string, viewerId?: string): Promise<PostWithAuthor | null> {
  if (!isUuid(id)) return null;
  return queryOne<PostWithAuthor>(
    `SELECT p.*,
      json_build_object(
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
      ) AS author,
      ${POST_PHOTOS},
      COALESCE($2::uuid IS NOT NULL AND EXISTS (
        SELECT 1 FROM post_likes l WHERE l.post_id = p.id AND l.user_id = $2
      ), FALSE) AS is_liked
     FROM posts p
     JOIN profiles pr ON p.user_id = pr.id
     WHERE p.id = $1`,
    [id, viewerId ?? null]
  );
}

export async function listPosts(options?: {
  limit?: number;
  offset?: number;
  user_id?: string;
  /** Text search over post content and tags. */
  q?: string;
  /** Signed-in profile id, used to compute `is_liked`. Omit for anonymous readers. */
  viewer_id?: string;
}): Promise<PostWithAuthor[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];
  let i = 1;

  if (options?.user_id) {
    conditions.push(`p.user_id = $${i++}`);
    params.push(options.user_id);
  }
  if (options?.viewer_id) {
    conditions.push(notBlocked('p.user_id', `$${i++}`));
    params.push(options.viewer_id);
  }
  if (options?.q) {
    conditions.push(`(p.content ILIKE $${i} OR $${i + 1} = ANY(p.tags))`);
    params.push(`%${options.q}%`, options.q.replace(/^#/, ''));
    i += 2;
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const limit = options?.limit || 20;
  const offset = options?.offset || 0;

  const viewerParam = i + 2; // sits after the limit/offset placeholders
  params.push(limit, offset, options?.viewer_id ?? null);
  return query<PostWithAuthor>(
    `SELECT p.*,
      json_build_object(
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
      ) AS author,
      ${POST_PHOTOS},
      COALESCE($${viewerParam}::uuid IS NOT NULL AND EXISTS (
        SELECT 1 FROM post_likes l WHERE l.post_id = p.id AND l.user_id = $${viewerParam}
      ), FALSE) AS is_liked
     FROM posts p
     JOIN profiles pr ON p.user_id = pr.id
     ${where}
     ORDER BY p.is_pinned DESC, p.created_at DESC
     LIMIT $${i++} OFFSET $${i}`,
    params
  );
}

/** Saves a post and its already-stored photos together, or neither. */
export async function createPost(data: {
  user_id: string;
  content: string;
  tags?: string[];
  photo_urls?: string[];
}): Promise<Post> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query<Post>(
      `INSERT INTO posts (user_id, content, tags)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [data.user_id, data.content, data.tags || []]
    );
    if (data.photo_urls?.length) {
      await client.query(
        `INSERT INTO photos (user_id, post_id, url, position)
         SELECT $1, $2, u.url, u.n FROM unnest($3::text[]) WITH ORDINALITY AS u(url, n)`,
        [data.user_id, rows[0].id, data.photo_urls]
      );
    }
    await client.query('COMMIT');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function likePost(postId: string, userId: string): Promise<boolean> {
  try {
    await query(
      `INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2)
       ON CONFLICT (post_id, user_id) DO NOTHING`,
      [postId, userId]
    );
    await query(
      'UPDATE posts SET likes_count = (SELECT COUNT(*) FROM post_likes WHERE post_id = $1) WHERE id = $1',
      [postId]
    );
    return true;
  } catch {
    return false;
  }
}

export async function unlikePost(postId: string, userId: string): Promise<boolean> {
  await query('DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2', [postId, userId]);
  await query(
    'UPDATE posts SET likes_count = (SELECT COUNT(*) FROM post_likes WHERE post_id = $1) WHERE id = $1',
    [postId]
  );
  return true;
}
