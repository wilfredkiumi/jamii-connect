import { query, queryOne } from './index';

export interface Invitation {
  id: string;
  code: string;
  inviter_id: string;
  invitee_email: string | null;
  invitee_profile_id: string | null;
  status: 'pending' | 'claimed' | 'expired';
  note: string | null;
  created_at: string;
  claimed_at: string | null;
}

export interface InvitationWithInviter extends Invitation {
  inviter_name: string | null;
  inviter_username: string | null;
}

function generateCode(): string {
  // 8-char base32-ish code, unambiguous (no 0/O/1/I)
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

export async function getOrCreateInvitation(inviterId: string): Promise<Invitation> {
  const existing = await queryOne<Invitation>(
    // The member's reusable share link. Email invites (invitee_email set) are
    // separate single-use rows, so they never replace the link.
    `SELECT * FROM invitations
     WHERE inviter_id = $1 AND status = 'pending' AND invitee_email IS NULL
     ORDER BY created_at DESC LIMIT 1`,
    [inviterId]
  );
  if (existing) return existing;

  const code = await uniqueCode();
  return queryOne<Invitation>(
    `INSERT INTO invitations (code, inviter_id) VALUES ($1, $2) RETURNING *`,
    [code, inviterId]
  ) as Promise<Invitation>;
}

async function uniqueCode(): Promise<string> {
  let code = generateCode();
  for (let attempts = 0; attempts < 5; attempts++) {
    const clash = await queryOne<{ id: string }>(`SELECT id FROM invitations WHERE code = $1`, [code]);
    if (!clash) break;
    code = generateCode();
  }
  return code;
}

/** Email invites a member can send in 24 hours, to keep SES reputation safe. */
export const EMAIL_INVITES_PER_DAY = 20;

export type EmailInviteResult =
  | { ok: true; invitation: Invitation }
  | { ok: false; reason: 'already_member' | 'already_invited' | 'daily_limit' };

/**
 * A single-use invite for one email address. The caller sends the email.
 * Refuses addresses that already have an account, repeat invites to the same
 * address within 7 days, and more than EMAIL_INVITES_PER_DAY a day.
 */
export async function createEmailInvitation(
  inviterId: string,
  email: string,
  note: string | null
): Promise<EmailInviteResult> {
  const normalised = email.trim().toLowerCase();

  const member = await queryOne<{ id: string }>(`SELECT id FROM profiles WHERE LOWER(email) = $1`, [normalised]);
  if (member) return { ok: false, reason: 'already_member' };

  const recent = await queryOne<{ id: string }>(
    `SELECT id FROM invitations
     WHERE inviter_id = $1 AND LOWER(invitee_email) = $2 AND created_at > NOW() - INTERVAL '7 days'`,
    [inviterId, normalised]
  );
  if (recent) return { ok: false, reason: 'already_invited' };

  const today = await queryOne<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM invitations
     WHERE inviter_id = $1 AND invitee_email IS NOT NULL AND created_at > NOW() - INTERVAL '24 hours'`,
    [inviterId]
  );
  if ((today?.n ?? 0) >= EMAIL_INVITES_PER_DAY) return { ok: false, reason: 'daily_limit' };

  const code = await uniqueCode();
  const invitation = (await queryOne<Invitation>(
    `INSERT INTO invitations (code, inviter_id, invitee_email, note) VALUES ($1, $2, $3, $4) RETURNING *`,
    [code, inviterId, normalised, note]
  )) as Invitation;
  return { ok: true, invitation };
}

export async function getInvitationByCode(code: string): Promise<InvitationWithInviter | null> {
  return queryOne<InvitationWithInviter>(
    `SELECT i.*, p.full_name AS inviter_name, p.username AS inviter_username
     FROM invitations i
     JOIN profiles p ON p.id = i.inviter_id
     WHERE i.code = UPPER($1) AND i.status = 'pending'`,
    [code.toUpperCase()]
  );
}

export async function listInvitationsByInviter(inviterId: string): Promise<Invitation[]> {
  return query<Invitation>(
    `SELECT * FROM invitations WHERE inviter_id = $1 ORDER BY created_at DESC`,
    [inviterId]
  );
}

export async function getInviterStats(inviterId: string): Promise<{ claimed: number; pending: number; total: number }> {
  // "Pending" means emailed invites not yet accepted; the reusable share link
  // itself is always pending and isn't counted.
  const row = await queryOne<{ claimed: number; pending: number; total: number }>(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'claimed')::int AS claimed,
       COUNT(*) FILTER (WHERE status = 'pending' AND invitee_email IS NOT NULL)::int AS pending,
       COUNT(*) FILTER (WHERE status = 'claimed' OR invitee_email IS NOT NULL)::int AS total
     FROM invitations WHERE inviter_id = $1`,
    [inviterId]
  );
  return row ?? { claimed: 0, pending: 0, total: 0 };
}

/**
 * Credits a new member to whoever invited them.
 *
 * Share links are reusable (one link dropped in a WhatsApp group should credit
 * everyone who joins through it), so claiming one records a separate claimed
 * row and leaves the link pending. Email invites are single-use and are
 * marked claimed themselves. A member is only ever credited once, and never
 * to themselves.
 */
export async function claimInvitation(
  code: string,
  inviteeProfileId: string,
  inviteeEmail?: string
): Promise<Invitation | null> {
  const invite = await queryOne<Invitation>(
    `SELECT * FROM invitations WHERE code = UPPER($1) AND status = 'pending'`,
    [code.toUpperCase()]
  );
  if (!invite || invite.inviter_id === inviteeProfileId) return null;

  const alreadyCredited = await queryOne<{ id: string }>(
    `SELECT id FROM invitations WHERE invitee_profile_id = $1 AND status = 'claimed'`,
    [inviteeProfileId]
  );
  if (alreadyCredited) return null;

  if (invite.invitee_email) {
    return queryOne<Invitation>(
      `UPDATE invitations
       SET status = 'claimed', invitee_profile_id = $1, claimed_at = NOW()
       WHERE id = $2 AND status = 'pending'
       RETURNING *`,
      [inviteeProfileId, invite.id]
    );
  }

  const claimCode = await uniqueCode();
  return queryOne<Invitation>(
    `INSERT INTO invitations (code, inviter_id, invitee_email, invitee_profile_id, status, note, claimed_at)
     VALUES ($1, $2, $3, $4, 'claimed', $5, NOW())
     RETURNING *`,
    [claimCode, invite.inviter_id, inviteeEmail?.toLowerCase() || null, inviteeProfileId, `link:${invite.code}`]
  );
}

/** Removes an email invite whose email never went out, so it can be retried. */
export async function deleteUnsentInvitation(id: string): Promise<void> {
  await query(`DELETE FROM invitations WHERE id = $1 AND status = 'pending' AND invitee_email IS NOT NULL`, [id]);
}
