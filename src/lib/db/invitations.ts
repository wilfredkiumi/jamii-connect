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
    `SELECT * FROM invitations WHERE inviter_id = $1 AND status = 'pending' ORDER BY created_at DESC LIMIT 1`,
    [inviterId]
  );
  if (existing) return existing;

  let code = generateCode();
  let attempts = 0;
  while (attempts < 5) {
    const clash = await queryOne<{ id: string }>(
      `SELECT id FROM invitations WHERE code = $1`,
      [code]
    );
    if (!clash) break;
    code = generateCode();
    attempts++;
  }

  return queryOne<Invitation>(
    `INSERT INTO invitations (code, inviter_id) VALUES ($1, $2) RETURNING *`,
    [code, inviterId]
  ) as Promise<Invitation>;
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
  const row = await queryOne<{ claimed_count: number; pending_count: number; total_count: number }>(
    `SELECT * FROM invitation_stats WHERE inviter_id = $1`,
    [inviterId]
  );
  if (!row) return { claimed: 0, pending: 0, total: 0 };
  return { claimed: row.claimed_count, pending: row.pending_count, total: row.total_count };
}

export async function claimInvitation(
  code: string,
  inviteeProfileId: string,
  inviteeEmail?: string
): Promise<Invitation | null> {
  const claimed = await queryOne<Invitation>(
    `UPDATE invitations
     SET status = 'claimed', invitee_profile_id = $1, invitee_email = COALESCE($2, invitee_email), claimed_at = NOW()
     WHERE code = UPPER($3) AND status = 'pending'
     RETURNING *`,
    [inviteeProfileId, inviteeEmail || null, code.toUpperCase()]
  );
  return claimed;
}
