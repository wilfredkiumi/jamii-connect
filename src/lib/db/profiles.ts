import { notBlocked } from './blocks';
import { query, queryOne } from './index';
import type { MemberProfile, Profile, ProfileWithStats } from '@/types/database';

export type { Profile, ProfileWithStats };

/** Bump when the Terms or Privacy Policy change materially. */
export const TERMS_VERSION = '2026-12';

export async function getProfileBySub(cognitoSub: string): Promise<Profile | null> {
  return queryOne<Profile>(
    'SELECT * FROM profiles WHERE cognito_sub = $1',
    [cognitoSub]
  );
}

export async function getProfileById(id: string): Promise<Profile | null> {
  return queryOne<Profile>(
    'SELECT * FROM profiles WHERE id = $1',
    [id]
  );
}

/**
 * Moves an existing profile onto a new Cognito identity, matched by email.
 *
 * Used when a member signs in from a different user pool than the one their
 * profile was created under (Jamii moved off the shared Vumi pool in Dec 2026).
 * Callers must only pass an email that Cognito has verified.
 */
export async function relinkProfileByEmail(
  email: string,
  cognitoSub: string
): Promise<Profile | null> {
  const existing = await queryOne<Profile>(
    'SELECT * FROM profiles WHERE LOWER(email) = LOWER($1)',
    [email]
  );
  if (!existing) return null;

  // Logged so a pool rollback can restore the previous sub.
  console.info('[auth] relinking profile', {
    profileId: existing.id,
    previousSub: existing.cognito_sub,
    newSub: cognitoSub,
  });

  return queryOne<Profile>(
    `UPDATE profiles SET cognito_sub = $2, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [existing.id, cognitoSub]
  );
}

export async function createProfile(data: {
  cognito_sub: string;
  email: string;
  full_name?: string;
  username?: string;
}): Promise<Profile> {
  // Profiles are only created for members who passed the signup form, which
  // requires confirming they meet the minimum age (Terms §2) and accept the current terms.
  // Two first requests can race to create the same profile; the loser reads
  // the winner's row instead of failing. Either unique column (cognito_sub or
  // email) can be the one that clashes, so no conflict target is named.
  const rows = await query<Profile>(
    `INSERT INTO profiles (cognito_sub, email, full_name, username, terms_accepted_at, terms_version)
     VALUES ($1, $2, $3, $4, NOW(), $5)
     ON CONFLICT DO NOTHING
     RETURNING *`,
    [data.cognito_sub, data.email, data.full_name || null, data.username || null, TERMS_VERSION]
  );
  if (rows[0]) return rows[0];
  const existing = await getProfileBySub(data.cognito_sub);
  if (!existing) throw new Error('Profile insert conflicted but no row found');
  return existing;
}

/**
 * Columns a user is allowed to change on their own profile.
 *
 * Deliberately excluded:
 *   - `id`, `cognito_sub`, `created_at`, `updated_at` — system-owned
 *   - `email`     — must stay in sync with the Cognito identity
 *   - `is_verified` — a trust signal; only an admin flow may grant it
 *
 * DECISION POINT: `username` is currently editable. It is UNIQUE and will
 * appear in profile URLs, so free renaming breaks inbound links and enables
 * handle-squatting. Remove it here if you want it set once at signup only.
 */
const EDITABLE_PROFILE_COLUMNS = new Set<string>([
  'username',
  'full_name',
  'avatar_url',
  'bio',
  'location',
  'country',
  'heritage_countries',
  'gender',
  'gender_description',
  'profession',
  'company',
  'education',
  'skills',
  'languages',
  'interests',
  'looking_for',
  'whatsapp_number',
  'linkedin_url',
  'twitter_url',
  'website_url',
  'is_mentor',
  'is_seeking_mentorship',
  'is_public_profile',
]);

export async function updateProfile(
  cognitoSub: string,
  updates: Record<string, unknown>
): Promise<Profile | null> {
  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  for (const [key, value] of Object.entries(updates)) {
    // Column names cannot be parameterized, so they must come from the
    // allowlist rather than from the request body.
    if (value === undefined || !EDITABLE_PROFILE_COLUMNS.has(key)) continue;
    fields.push(`"${key}" = $${i}`);
    values.push(value);
    i++;
  }

  if (fields.length === 0) return getProfileBySub(cognitoSub);

  values.push(cognitoSub);
  const rows = await query<Profile>(
    `UPDATE profiles SET ${fields.join(', ')}, updated_at = NOW()
     WHERE cognito_sub = $${i} RETURNING *`,
    values
  );
  return rows[0] || null;
}

/**
 * Columns safe to show other members. Never include email, whatsapp_number,
 * cognito_sub or stripe_customer_id here: this projection is what the member
 * directory returns.
 */
const PUBLIC_PROFILE_COLUMNS = [
  'id', 'username', 'full_name', 'avatar_url', 'bio', 'location', 'country',
  'heritage_countries', 'gender', 'gender_description', 'profession', 'company', 'skills', 'languages',
  'interests', 'is_mentor', 'is_seeking_mentorship', 'is_verified',
  'linkedin_url', 'website_url', 'account_type',
].join(', ');

/** Same columns, but gender is for signed-in members only. */
const SIGNED_OUT_PROFILE_COLUMNS = PUBLIC_PROFILE_COLUMNS.replace(
  'gender, gender_description',
  'NULL::text AS gender, NULL::text AS gender_description'
);

export type PublicProfile = Pick<
  Profile,
  | 'id' | 'username' | 'full_name' | 'avatar_url' | 'bio' | 'location' | 'country'
  | 'heritage_countries' | 'gender' | 'gender_description' | 'profession' | 'company' | 'skills' | 'languages'
  | 'interests' | 'is_mentor' | 'is_seeking_mentorship' | 'is_verified'
  | 'linkedin_url' | 'website_url' | 'account_type'
>;

/**
 * One member's page. Null when there is no such member, or the profile is
 * private and the viewer is neither its owner nor a moderator. Signed-out
 * visitors (viewer null) only ever see public profiles, with no connection.
 */
export async function getMemberProfile(
  id: string,
  viewer: { id: string; is_admin: boolean } | null
): Promise<Omit<MemberProfile, 'photos'> | null> {
  if (!viewer) {
    return queryOne<Omit<MemberProfile, 'photos'>>(
      `SELECT ${SIGNED_OUT_PROFILE_COLUMNS}, is_public_profile, created_at, NULL AS connection
       FROM profiles p
       WHERE p.id = $1 AND p.is_public_profile IS TRUE`,
      [id]
    );
  }
  return queryOne<Omit<MemberProfile, 'photos'>>(
    `SELECT ${PUBLIC_PROFILE_COLUMNS}, is_public_profile, created_at,
      (SELECT json_build_object('id', c.id, 'status', c.status, 'sent_by_me', c.requester_id = $2)
        FROM connections c
        WHERE (c.requester_id = $2 AND c.addressee_id = p.id)
           OR (c.requester_id = p.id AND c.addressee_id = $2)
        -- Each side can have asked once, so there may be two rows.
        ORDER BY (c.status = 'accepted') DESC, (c.status = 'pending') DESC, c.created_at DESC
        LIMIT 1
      ) AS connection
     FROM profiles p
     WHERE p.id = $1 AND (p.is_public_profile IS TRUE OR p.id = $2 OR $3::boolean)
       -- A member who blocked the viewer disappears for them (moderators still see them).
       AND ($3::boolean OR NOT EXISTS (
         SELECT 1 FROM member_blocks mb WHERE mb.blocker_id = p.id AND mb.blocked_id = $2
       ))`,
    [id, viewer.id, viewer.is_admin]
  );
}

const MAX_PAGE_SIZE = 50;
function clampLimit(limit?: number): number {
  if (!limit || !Number.isFinite(limit) || limit < 1) return 20;
  return Math.min(Math.floor(limit), MAX_PAGE_SIZE);
}

export async function listProfiles(options?: {
  limit?: number;
  offset?: number;
  /** Country the member lives in now. */
  country?: string;
  /** Country of origin: matches any of the member's heritage countries. */
  heritage?: string;
  is_mentor?: boolean;
  q?: string;
  /**
   * Ranks people like the viewer first: same country of origin and same
   * country of residence, then either one, then newest.
   */
  relevantTo?: { country: string | null; heritage_countries: string[] | null };
  /** Gender is only sent to signed-in members. */
  signedIn?: boolean;
  /** Signed-in profile id: members blocked either way are left out. */
  viewerId?: string;
}): Promise<PublicProfile[]> {
  // Private profiles never appear in the directory.
  const conditions: string[] = ['is_public_profile = TRUE'];
  const params: unknown[] = [];
  let i = 1;

  if (options?.country) {
    conditions.push(`LOWER(country) = LOWER($${i++})`);
    params.push(options.country);
  }
  if (options?.heritage) {
    conditions.push(`EXISTS (SELECT 1 FROM unnest(heritage_countries) h WHERE LOWER(h) = LOWER($${i++}))`);
    params.push(options.heritage);
  }
  if (options?.viewerId) {
    conditions.push(notBlocked('profiles.id', `$${i++}`));
    params.push(options.viewerId);
  }
  if (options?.is_mentor !== undefined) {
    conditions.push(`is_mentor = $${i++}`);
    params.push(options.is_mentor);
  }

  if (options?.q) {
    conditions.push(
      `(full_name ILIKE $${i} OR username ILIKE $${i} OR profession ILIKE $${i} OR company ILIKE $${i}
        OR location ILIKE $${i} OR country ILIKE $${i} OR array_to_string(heritage_countries, ' ') ILIKE $${i})`
    );
    params.push(`%${options.q}%`);
    i++;
  }

  let order = 'created_at DESC';
  const viewer = options?.relevantTo;
  if (viewer && (viewer.country || viewer.heritage_countries?.length)) {
    const sameHome = `COALESCE(heritage_countries && $${i++}::text[], FALSE)`;
    params.push(viewer.heritage_countries ?? []);
    const sameCountry = `COALESCE(LOWER(country) = LOWER($${i++}), FALSE)`;
    params.push(viewer.country);
    order = `(${sameHome} AND ${sameCountry}) DESC, ${sameHome} DESC, ${sameCountry} DESC, created_at DESC`;
  }

  const where = `WHERE ${conditions.join(' AND ')}`;
  const limit = clampLimit(options?.limit);
  const offset = Math.max(0, Math.floor(options?.offset || 0));

  params.push(limit, offset);
  return query<PublicProfile>(
    `SELECT ${options?.signedIn ? PUBLIC_PROFILE_COLUMNS : SIGNED_OUT_PROFILE_COLUMNS} FROM profiles ${where} ORDER BY ${order} LIMIT $${i++} OFFSET $${i}`,
    params
  );
}

/**
 * The signed-in user's profile with engagement counts. The counts are derived
 * rather than stored, so they cannot drift out of sync with the source tables.
 */
export async function getProfileWithStats(cognitoSub: string): Promise<ProfileWithStats | null> {
  return queryOne<ProfileWithStats>(
    `SELECT p.*,
      (SELECT COUNT(*) FROM connections c
        WHERE c.status = 'accepted' AND (c.requester_id = p.id OR c.addressee_id = p.id)
      )::int AS connection_count,
      (SELECT COUNT(*) FROM posts po WHERE po.user_id = p.id)::int AS posts_count,
      (SELECT COUNT(*) FROM event_attendees a
        WHERE a.user_id = p.id AND a.status = 'attending'
      )::int AS events_attended
     FROM profiles p
     WHERE p.cognito_sub = $1`,
    [cognitoSub]
  );
}
