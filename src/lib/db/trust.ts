import { createHash, randomInt, timingSafeEqual } from 'crypto';
import { query, queryOne } from './index';
import type { Profile } from '@/types/database';
import { evaluateTrust, type TrustStatus } from '@/lib/trust/rules';
import { TRUST_MIN_DAYS, VOUCHES_PER_WEEK } from '@/lib/trust/config';

type TrustProfile = Pick<
  Profile,
  'id' | 'is_admin' | 'trusted_at' | 'vouched_at' | 'phone_verified_at' | 'needs_vouch' | 'created_at' | 'country'
>;

/** Accepted connections with members who joined over TRUST_MIN_DAYS ago. */
async function establishedConnections(profileId: string): Promise<number> {
  const row = await queryOne<{ n: number }>(
    `SELECT COUNT(*)::int AS n
     FROM connections c
     JOIN profiles o ON o.id = CASE WHEN c.requester_id = $1 THEN c.addressee_id ELSE c.requester_id END
     WHERE (c.requester_id = $1 OR c.addressee_id = $1)
       AND c.status = 'accepted'
       AND o.created_at < NOW() - make_interval(days => $2)`,
    [profileId, TRUST_MIN_DAYS]
  );
  return row?.n ?? 0;
}

export async function getTrustStatus(profile: TrustProfile): Promise<TrustStatus> {
  // Grandfathered members and admins skip the connection count.
  const quick = evaluateTrust({ ...profile, established_connections: 0 });
  if (quick.trusted && (profile.is_admin || profile.trusted_at)) return quick;
  return evaluateTrust({ ...profile, established_connections: await establishedConnections(profile.id) });
}

export async function getTrustStatusById(profileId: string): Promise<TrustStatus | null> {
  const profile = await queryOne<TrustProfile>(
    `SELECT id, is_admin, trusted_at, vouched_at, phone_verified_at, needs_vouch, created_at, country FROM profiles WHERE id = $1`,
    [profileId]
  );
  return profile ? getTrustStatus(profile) : null;
}

/** Records where a new member signed up from, and whether they need a vouch. */
export async function recordSignupCountry(profileId: string, country: string | null, needsVouch: boolean) {
  await query(
    `UPDATE profiles SET signup_country = COALESCE(signup_country, $2), needs_vouch = needs_vouch OR $3 WHERE id = $1`,
    [profileId, country, needsVouch]
  );
}

export async function markNeedsVouch(profileId: string) {
  await query(`UPDATE profiles SET needs_vouch = TRUE WHERE id = $1`, [profileId]);
}

// ---------------------------------------------------------------------------
// Vouching

export async function vouchesGivenThisWeek(voucherId: string): Promise<number> {
  const row = await queryOne<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM vouches WHERE voucher_id = $1 AND created_at > NOW() - INTERVAL '7 days'`,
    [voucherId]
  );
  return row?.n ?? 0;
}

export type VouchResult =
  | { ok: true; first: boolean }
  | { ok: false; reason: 'self' | 'not_trusted' | 'weekly_limit' | 'not_found' };

export type VouchSource = 'manual' | 'invite_link' | 'invite_email' | 'admin';

/**
 * One member vouching for another. The voucher must be trusted, and members
 * (not admins) can give VOUCHES_PER_WEEK a week, so one account can't wave in
 * a crowd. The first vouch sets vouched_at; later ones are kept as history.
 */
export async function vouchFor(
  voucher: TrustProfile,
  voucheeId: string,
  source: VouchSource = 'manual'
): Promise<VouchResult> {
  if (voucher.id === voucheeId) return { ok: false, reason: 'self' };
  const status = await getTrustStatus(voucher);
  if (!status.trusted) return { ok: false, reason: 'not_trusted' };
  if (!voucher.is_admin && (await vouchesGivenThisWeek(voucher.id)) >= VOUCHES_PER_WEEK) {
    return { ok: false, reason: 'weekly_limit' };
  }
  const vouchee = await queryOne<{ id: string }>(`SELECT id FROM profiles WHERE id = $1`, [voucheeId]);
  if (!vouchee) return { ok: false, reason: 'not_found' };

  await query(
    `INSERT INTO vouches (voucher_id, vouchee_id, source) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
    [voucher.id, voucheeId, voucher.is_admin ? 'admin' : source]
  );
  const updated = await queryOne<{ id: string }>(
    `UPDATE profiles SET vouched_at = NOW(), vouched_by = $2 WHERE id = $1 AND vouched_at IS NULL RETURNING id`,
    [voucheeId, voucher.id]
  );
  return { ok: true, first: Boolean(updated) };
}

/** Whether `voucherId` has already vouched for `voucheeId`. */
export async function hasVouched(voucherId: string, voucheeId: string): Promise<boolean> {
  const row = await queryOne<{ id: string }>(
    `SELECT id FROM vouches WHERE voucher_id = $1 AND vouchee_id = $2`,
    [voucherId, voucheeId]
  );
  return Boolean(row);
}

// ---------------------------------------------------------------------------
// Connection request limits

export async function requestsSentToday(profileId: string): Promise<number> {
  const row = await queryOne<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM connections WHERE requester_id = $1 AND created_at > NOW() - INTERVAL '24 hours'`,
    [profileId]
  );
  return row?.n ?? 0;
}

// ---------------------------------------------------------------------------
// Phone verification

export const CODE_TTL_MINUTES = 10;
export const MAX_ATTEMPTS = 5;
/** Codes per member in 15 minutes, and per phone number in 24 hours. */
export const CODES_PER_15_MIN = 3;
export const CODES_PER_NUMBER_PER_DAY = 5;

function hashCode(profileId: string, code: string): string {
  return createHash('sha256').update(`${profileId}:${code}`).digest('hex');
}

export function newCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export type StartResult =
  | { ok: true; id: string }
  | { ok: false; reason: 'taken' | 'rate_limited' };

export async function startPhoneVerification(profileId: string, e164: string, code: string): Promise<StartResult> {
  const taken = await queryOne<{ id: string }>(
    `SELECT id FROM profiles WHERE phone_number = $1 AND id <> $2`,
    [e164, profileId]
  );
  if (taken) return { ok: false, reason: 'taken' };

  const recent = await queryOne<{ mine: number; number: number }>(
    `SELECT
       COUNT(*) FILTER (WHERE profile_id = $1 AND created_at > NOW() - INTERVAL '15 minutes')::int AS mine,
       COUNT(*) FILTER (WHERE phone_number = $2 AND created_at > NOW() - INTERVAL '24 hours')::int AS number
     FROM phone_verifications
     WHERE profile_id = $1 OR phone_number = $2`,
    [profileId, e164]
  );
  if ((recent?.mine ?? 0) >= CODES_PER_15_MIN || (recent?.number ?? 0) >= CODES_PER_NUMBER_PER_DAY) {
    return { ok: false, reason: 'rate_limited' };
  }

  const row = await queryOne<{ id: string }>(
    `INSERT INTO phone_verifications (profile_id, phone_number, code_hash, expires_at)
     VALUES ($1, $2, $3, NOW() + make_interval(mins => $4))
     RETURNING id`,
    [profileId, e164, hashCode(profileId, code), CODE_TTL_MINUTES]
  );
  return { ok: true, id: row!.id };
}

/** Removes a code whose SMS never went out, so it doesn't count against the limits. */
export async function deletePhoneVerification(id: string) {
  await query(`DELETE FROM phone_verifications WHERE id = $1 AND verified_at IS NULL`, [id]);
}

export type ConfirmResult =
  | { ok: true; phone_number: string }
  | { ok: false; reason: 'no_code' | 'expired' | 'too_many_attempts' | 'wrong_code' | 'taken' };

export async function confirmPhoneVerification(profileId: string, code: string): Promise<ConfirmResult> {
  const pending = await queryOne<{ id: string; phone_number: string; code_hash: string; attempts: number; expired: boolean }>(
    `SELECT id, phone_number, code_hash, attempts, expires_at < NOW() AS expired
     FROM phone_verifications
     WHERE profile_id = $1 AND verified_at IS NULL
     ORDER BY created_at DESC LIMIT 1`,
    [profileId]
  );
  if (!pending) return { ok: false, reason: 'no_code' };
  if (pending.expired) return { ok: false, reason: 'expired' };
  if (pending.attempts >= MAX_ATTEMPTS) return { ok: false, reason: 'too_many_attempts' };

  const given = Buffer.from(hashCode(profileId, code.trim()));
  const expected = Buffer.from(pending.code_hash);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    await query(`UPDATE phone_verifications SET attempts = attempts + 1 WHERE id = $1`, [pending.id]);
    return { ok: false, reason: 'wrong_code' };
  }

  try {
    await query(
      `UPDATE profiles SET phone_number = $2, phone_verified_at = NOW(), updated_at = NOW() WHERE id = $1`,
      [profileId, pending.phone_number]
    );
  } catch (error) {
    // The unique index: someone else verified this number in the meantime.
    if ((error as { code?: string }).code === '23505') return { ok: false, reason: 'taken' };
    throw error;
  }
  await query(`UPDATE phone_verifications SET verified_at = NOW() WHERE id = $1`, [pending.id]);
  return { ok: true, phone_number: pending.phone_number };
}
