import { deletePhotos } from '@/lib/photos';
import { query, queryOne } from './index';

/**
 * Member-generated content types, the table each lives in and the column that
 * holds its owner. Used by report, delete and moderation code so the mapping
 * lives in one place. Table and column names here are constants, never input.
 */
export const CONTENT_TABLES = {
  post: { table: 'posts', owner: 'user_id' },
  job: { table: 'jobs', owner: 'posted_by' },
  event: { table: 'events', owner: 'created_by' },
  service: { table: 'services', owner: 'provider_id' },
  forum_topic: { table: 'forum_topics', owner: 'author_id' },
  forum_post: { table: 'forum_posts', owner: 'author_id' },
  profile: { table: 'profiles', owner: 'id' },
  photo: { table: 'photos', owner: 'user_id' },
} as const;

export type ContentType = keyof typeof CONTENT_TABLES;

export async function getContentOwner(type: ContentType, id: string): Promise<string | null | undefined> {
  const { table, owner } = CONTENT_TABLES[type];
  const row = await queryOne<{ owner: string | null }>(
    `SELECT ${owner} AS owner FROM ${table} WHERE id = $1`,
    [id]
  );
  // undefined = no such item; null = item exists but its author was deleted.
  return row ? row.owner : undefined;
}

export type DeleteResult = 'deleted' | 'not_found' | 'forbidden' | 'has_tickets';

/**
 * Delete one item if the actor owns it or is a moderator. Events with valid
 * paid tickets cannot be deleted (buyers would lose their tickets); cancel and
 * refund first. Deleting a forum reply keeps the topic's reply count in step.
 */
export async function deleteContent(
  type: Exclude<ContentType, 'profile'>,
  id: string,
  actor: { id: string; is_admin: boolean }
): Promise<DeleteResult> {
  const owner = await getContentOwner(type, id);
  if (owner === undefined) return 'not_found';
  if (owner !== actor.id && !actor.is_admin) return 'forbidden';

  if (type === 'event') {
    const sold = await queryOne<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM event_tickets WHERE event_id = $1 AND status = 'valid'`,
      [id]
    );
    if (sold && sold.n > 0) return 'has_tickets';
  }

  // Read before the delete, because a post takes its photo rows with it.
  const photos =
    type === 'post' || type === 'photo'
      ? await query<{ id: string; url: string }>(
          `SELECT id, url FROM photos WHERE ${type === 'post' ? 'post_id' : 'id'} = $1`,
          [id]
        )
      : [];

  const { table } = CONTENT_TABLES[type];
  const deleted = await query<{ topic_id?: string }>(
    `DELETE FROM ${table} WHERE id = $1 RETURNING ${type === 'forum_post' ? 'topic_id' : 'id'}`,
    [id]
  );
  if (type === 'forum_post' && deleted[0]?.topic_id) {
    await query(
      `UPDATE forum_topics SET replies_count = (SELECT COUNT(*) FROM forum_posts WHERE topic_id = $1)
       WHERE id = $1`,
      [deleted[0].topic_id]
    );
  }
  await deletePhotos(photos.map((p) => p.url));
  // Close any open reports on the removed item and on photos that went with it.
  await query(
    `UPDATE content_reports SET status = 'actioned', resolved_by = $3, resolved_at = NOW()
     WHERE status = 'open'
       AND ((content_type = $1 AND content_id = $2)
         OR (content_type = 'photo' AND content_id = ANY($4::uuid[])))`,
    [type, id, actor.id, photos.map((p) => p.id)]
  );
  return 'deleted';
}

export interface ContentReport {
  id: string;
  reporter_id: string | null;
  content_type: ContentType;
  content_id: string;
  reason: string;
  details: string | null;
  status: 'open' | 'actioned' | 'dismissed';
  created_at: string;
  report_count: number;
  preview: string | null;
}

export async function createReport(input: {
  reporter_id: string;
  content_type: ContentType;
  content_id: string;
  reason: string;
  details?: string | null;
}): Promise<void> {
  await query(
    `INSERT INTO content_reports (reporter_id, content_type, content_id, reason, details)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (reporter_id, content_type, content_id) DO NOTHING`,
    [input.reporter_id, input.content_type, input.content_id, input.reason, input.details ?? null]
  );
}

/** Open reports, newest first, with how many members reported the same item and a text preview. */
export async function listReports(status: 'open' | 'actioned' | 'dismissed' = 'open'): Promise<ContentReport[]> {
  return query<ContentReport>(
    `SELECT r.*,
       (SELECT COUNT(*)::int FROM content_reports r2
         WHERE r2.content_type = r.content_type AND r2.content_id = r.content_id) AS report_count,
       CASE r.content_type
         WHEN 'post' THEN (SELECT COALESCE(NULLIF(LEFT(content, 300), ''), 'Photo post with no text')
           FROM posts WHERE id = r.content_id)
         WHEN 'job' THEN (SELECT title || ' — ' || company FROM jobs WHERE id = r.content_id)
         WHEN 'event' THEN (SELECT title FROM events WHERE id = r.content_id)
         WHEN 'service' THEN (SELECT service_name FROM services WHERE id = r.content_id)
         WHEN 'forum_topic' THEN (SELECT title FROM forum_topics WHERE id = r.content_id)
         WHEN 'forum_post' THEN (SELECT LEFT(content, 300) FROM forum_posts WHERE id = r.content_id)
         WHEN 'profile' THEN (SELECT COALESCE(full_name, username, 'Member with no name')
           FROM profiles WHERE id = r.content_id)
         WHEN 'photo' THEN (SELECT url FROM photos WHERE id = r.content_id)
       END AS preview
     FROM content_reports r
     WHERE r.status = $1
     ORDER BY r.created_at DESC
     LIMIT 200`,
    [status]
  );
}

export async function resolveReport(
  reportId: string,
  status: 'actioned' | 'dismissed',
  moderatorId: string
): Promise<ContentReport | null> {
  return queryOne<ContentReport>(
    `UPDATE content_reports SET status = $2, resolved_by = $3, resolved_at = NOW()
     WHERE id = $1 RETURNING *`,
    [reportId, status, moderatorId]
  );
}

/**
 * Owner-only edit. `data` must already be validated by a schema, so its keys
 * are known column names; they are still checked against a strict pattern
 * because column names cannot be parameterised.
 */
export async function updateOwnedContent<T>(
  type: 'post' | 'job' | 'event' | 'service',
  id: string,
  ownerId: string,
  data: Record<string, unknown>
): Promise<T | 'not_found' | 'forbidden'> {
  const owner = await getContentOwner(type, id);
  if (owner === undefined) return 'not_found';
  if (owner !== ownerId) return 'forbidden';

  const entries = Object.entries(data).filter(([, v]) => v !== undefined);
  if (entries.length === 0) {
    const { table } = CONTENT_TABLES[type];
    return (await queryOne<T>(`SELECT * FROM ${table} WHERE id = $1`, [id])) as T;
  }
  const sets = entries.map(([k], i) => {
    if (!/^[a-z_]+$/.test(k)) throw new Error(`Bad column ${k}`);
    return `"${k}" = $${i + 2}`;
  });
  const { table } = CONTENT_TABLES[type];
  const hasUpdatedAt = type !== 'job';
  const row = await queryOne<T>(
    `UPDATE ${table} SET ${sets.join(', ')}${hasUpdatedAt ? ', updated_at = NOW()' : ''}
     WHERE id = $1 RETURNING *`,
    [id, ...entries.map(([, v]) => v)]
  );
  return row as T;
}
