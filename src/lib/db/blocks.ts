import { isUuid, query, queryOne } from './index';

/**
 * SQL condition: true when neither the viewer nor `column`'s member has
 * blocked the other. `viewer` is a placeholder like `$3` holding a profile id
 * or NULL (signed-out readers see everything public).
 */
export function notBlocked(column: string, viewer: string): string {
  return `NOT EXISTS (
    SELECT 1 FROM member_blocks mb
    WHERE (mb.blocker_id = ${viewer}::uuid AND mb.blocked_id = ${column})
       OR (mb.blocker_id = ${column} AND mb.blocked_id = ${viewer}::uuid)
  )`;
}

export interface BlockedMember {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  blocked_at: string;
}

/** Blocks a member and removes any connection or pending request between the two. */
export async function blockMember(blockerId: string, blockedId: string): Promise<boolean> {
  if (blockerId === blockedId || !isUuid(blockedId)) return false;
  const exists = await queryOne<{ id: string }>('SELECT id FROM profiles WHERE id = $1', [blockedId]);
  if (!exists) return false;
  await query(
    `INSERT INTO member_blocks (blocker_id, blocked_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [blockerId, blockedId]
  );
  await query(
    `DELETE FROM connections
     WHERE (requester_id = $1 AND addressee_id = $2) OR (requester_id = $2 AND addressee_id = $1)`,
    [blockerId, blockedId]
  );
  return true;
}

export async function unblockMember(blockerId: string, blockedId: string): Promise<void> {
  if (!isUuid(blockedId)) return;
  await query('DELETE FROM member_blocks WHERE blocker_id = $1 AND blocked_id = $2', [blockerId, blockedId]);
}

/** Whether `viewerId` blocked `otherId`, and whether `otherId` blocked the viewer. */
export async function blockStatus(viewerId: string, otherId: string): Promise<{ blocked_by_me: boolean; blocked_me: boolean }> {
  if (!isUuid(otherId)) return { blocked_by_me: false, blocked_me: false };
  const row = await queryOne<{ blocked_by_me: boolean; blocked_me: boolean }>(
    `SELECT
       EXISTS (SELECT 1 FROM member_blocks WHERE blocker_id = $1 AND blocked_id = $2) AS blocked_by_me,
       EXISTS (SELECT 1 FROM member_blocks WHERE blocker_id = $2 AND blocked_id = $1) AS blocked_me`,
    [viewerId, otherId]
  );
  return row ?? { blocked_by_me: false, blocked_me: false };
}

export async function isBlockedEitherWay(a: string, b: string): Promise<boolean> {
  const s = await blockStatus(a, b);
  return s.blocked_by_me || s.blocked_me;
}

export async function listBlocked(blockerId: string): Promise<BlockedMember[]> {
  return query<BlockedMember>(
    `SELECT p.id, p.full_name, p.avatar_url, mb.created_at AS blocked_at
     FROM member_blocks mb JOIN profiles p ON p.id = mb.blocked_id
     WHERE mb.blocker_id = $1
     ORDER BY mb.created_at DESC`,
    [blockerId]
  );
}
