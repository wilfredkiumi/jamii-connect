import pool, { query, queryOne } from './index';
import { MAX_GALLERY_PHOTOS } from '@/lib/photo-limits';
import type { Photo } from '@/types/database';

/** Gallery photos and post photos together, newest first. */
export async function listMemberPhotos(userId: string): Promise<Photo[]> {
  return query<Photo>(
    `SELECT id, url, post_id FROM photos WHERE user_id = $1
     ORDER BY created_at DESC, position LIMIT 60`,
    [userId]
  );
}

export async function countGalleryPhotos(userId: string): Promise<number> {
  const row = await queryOne<{ n: number }>(
    'SELECT COUNT(*)::int AS n FROM photos WHERE user_id = $1 AND post_id IS NULL',
    [userId]
  );
  return row?.n ?? 0;
}

/** Returns null when the gallery is already full. */
export async function addGalleryPhoto(userId: string, url: string): Promise<Photo | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Uploads for one member queue here, so two at once cannot both take the last place.
    await client.query('SELECT id FROM profiles WHERE id = $1 FOR UPDATE', [userId]);
    const { rows } = await client.query<Photo>(
      `INSERT INTO photos (user_id, url)
       SELECT $1, $2
       WHERE (SELECT COUNT(*) FROM photos WHERE user_id = $1 AND post_id IS NULL) < $3
       RETURNING id, url, post_id`,
      [userId, url, MAX_GALLERY_PHOTOS]
    );
    await client.query('COMMIT');
    return rows[0] ?? null;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
