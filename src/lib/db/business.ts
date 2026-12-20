import { createHash, randomInt, timingSafeEqual } from 'crypto';
import pool, { query, queryOne } from './index';

export type BusinessStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'suspended';

export interface BusinessProfile {
  profile_id: string;
  company_name: string;
  registration_number: string | null;
  registration_country: string | null;
  website: string;
  domain: string;
  work_email: string;
  email_verified_at: string | null;
  category: string;
  description: string | null;
  contact_name: string | null;
  status: BusinessStatus;
  review_note: string | null;
  reviewed_at: string | null;
  submitted_at: string | null;
  created_at: string;
}

/** What members and visitors see on a business's page. */
export type PublicBusiness = Pick<
  BusinessProfile,
  'profile_id' | 'company_name' | 'website' | 'domain' | 'category' | 'description' | 'registration_country'
>;

export async function getBusiness(profileId: string): Promise<BusinessProfile | null> {
  return queryOne<BusinessProfile>(`SELECT * FROM business_profiles WHERE profile_id = $1`, [profileId]);
}

export async function getApprovedBusiness(profileId: string): Promise<PublicBusiness | null> {
  return queryOne<PublicBusiness>(
    `SELECT profile_id, company_name, website, domain, category, description, registration_country
     FROM business_profiles WHERE profile_id = $1 AND status = 'approved'`,
    [profileId]
  );
}

export interface BusinessApplication {
  company_name: string;
  registration_number?: string | null;
  registration_country?: string | null;
  website: string;
  domain: string;
  work_email: string;
  category: string;
  description?: string | null;
  contact_name?: string | null;
}

export type SaveResult = { ok: true; business: BusinessProfile } | { ok: false; reason: 'locked' | 'domain_taken' };

/**
 * Creates or edits a business application. Changing the work email clears its
 * verification. Approved and pending applications can't be edited here, and a
 * domain another account has pending or approved is refused.
 */
export async function saveApplication(profileId: string, app: BusinessApplication): Promise<SaveResult> {
  const existing = await getBusiness(profileId);
  if (existing && (existing.status === 'approved' || existing.status === 'pending' || existing.status === 'suspended')) {
    return { ok: false, reason: 'locked' };
  }
  const clash = await queryOne<{ profile_id: string }>(
    `SELECT profile_id FROM business_profiles WHERE domain = $1 AND status IN ('pending', 'approved') AND profile_id <> $2`,
    [app.domain, profileId]
  );
  if (clash) return { ok: false, reason: 'domain_taken' };

  const business = await queryOne<BusinessProfile>(
    `INSERT INTO business_profiles
       (profile_id, company_name, registration_number, registration_country, website, domain, work_email, category, description, contact_name, status)
     VALUES ($1, $2, $3, $4, $5, $6, LOWER($7), $8, $9, $10, 'draft')
     ON CONFLICT (profile_id) DO UPDATE SET
       company_name = EXCLUDED.company_name,
       registration_number = EXCLUDED.registration_number,
       registration_country = EXCLUDED.registration_country,
       website = EXCLUDED.website,
       domain = EXCLUDED.domain,
       email_verified_at = CASE WHEN business_profiles.work_email = EXCLUDED.work_email THEN business_profiles.email_verified_at END,
       work_email = EXCLUDED.work_email,
       category = EXCLUDED.category,
       description = EXCLUDED.description,
       contact_name = EXCLUDED.contact_name,
       status = 'draft',
       updated_at = NOW()
     RETURNING *`,
    [
      profileId,
      app.company_name,
      app.registration_number ?? null,
      app.registration_country ?? null,
      app.website,
      app.domain,
      app.work_email,
      app.category,
      app.description ?? null,
      app.contact_name ?? null,
    ]
  );
  return { ok: true, business: business! };
}

// ---------------------------------------------------------------------------
// Work email verification

export const BUSINESS_CODE_TTL_MINUTES = 15;
const MAX_ATTEMPTS = 5;
const CODES_PER_HOUR = 5;

function hashCode(profileId: string, code: string) {
  return createHash('sha256').update(`business:${profileId}:${code}`).digest('hex');
}

export function newBusinessCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export async function startBusinessEmailVerification(
  profileId: string,
  email: string,
  code: string
): Promise<{ ok: true; id: string } | { ok: false; reason: 'rate_limited' }> {
  const recent = await queryOne<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM business_email_verifications WHERE profile_id = $1 AND created_at > NOW() - INTERVAL '1 hour'`,
    [profileId]
  );
  if ((recent?.n ?? 0) >= CODES_PER_HOUR) return { ok: false, reason: 'rate_limited' };
  const row = await queryOne<{ id: string }>(
    `INSERT INTO business_email_verifications (profile_id, email, code_hash, expires_at)
     VALUES ($1, LOWER($2), $3, NOW() + make_interval(mins => $4)) RETURNING id`,
    [profileId, email, hashCode(profileId, code), BUSINESS_CODE_TTL_MINUTES]
  );
  return { ok: true, id: row!.id };
}

export async function deleteBusinessEmailVerification(id: string) {
  await query(`DELETE FROM business_email_verifications WHERE id = $1 AND verified_at IS NULL`, [id]);
}

export type BusinessConfirmResult =
  | { ok: true }
  | { ok: false; reason: 'no_code' | 'expired' | 'too_many_attempts' | 'wrong_code' | 'email_changed' };

export async function confirmBusinessEmail(profileId: string, code: string): Promise<BusinessConfirmResult> {
  const pending = await queryOne<{ id: string; email: string; code_hash: string; attempts: number; expired: boolean }>(
    `SELECT id, email, code_hash, attempts, expires_at < NOW() AS expired
     FROM business_email_verifications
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
    await query(`UPDATE business_email_verifications SET attempts = attempts + 1 WHERE id = $1`, [pending.id]);
    return { ok: false, reason: 'wrong_code' };
  }

  // Only counts if the application still uses the address the code went to.
  const updated = await queryOne<{ profile_id: string }>(
    `UPDATE business_profiles SET email_verified_at = NOW(), updated_at = NOW()
     WHERE profile_id = $1 AND work_email = $2 RETURNING profile_id`,
    [profileId, pending.email]
  );
  if (!updated) return { ok: false, reason: 'email_changed' };
  await query(`UPDATE business_email_verifications SET verified_at = NOW() WHERE id = $1`, [pending.id]);
  return { ok: true };
}

/** Sends a verified draft (or a rejected one, re-edited) to the admins. */
export async function submitForReview(profileId: string): Promise<BusinessProfile | null> {
  return queryOne<BusinessProfile>(
    `UPDATE business_profiles SET status = 'pending', submitted_at = NOW(), updated_at = NOW()
     WHERE profile_id = $1 AND status IN ('draft', 'rejected') AND email_verified_at IS NOT NULL
     RETURNING *`,
    [profileId]
  );
}

// ---------------------------------------------------------------------------
// Admin review

export interface BusinessForReview extends BusinessProfile {
  account_name: string | null;
  account_email: string;
  account_created_at: string;
}

export async function listBusinesses(status?: BusinessStatus): Promise<BusinessForReview[]> {
  return query<BusinessForReview>(
    `SELECT b.*, p.full_name AS account_name, p.email AS account_email, p.created_at AS account_created_at
     FROM business_profiles b JOIN profiles p ON p.id = b.profile_id
     WHERE ($1::text IS NULL AND b.status <> 'draft') OR b.status = $1
     ORDER BY b.submitted_at DESC NULLS LAST
     LIMIT 200`,
    [status ?? null]
  );
}

export type ReviewDecision = 'approve' | 'reject' | 'suspend';

/**
 * Approving makes the account a business: the Business label, trusted, and
 * exempt from the diaspora-number rule for listings. Rejecting or suspending
 * takes that away again.
 */
export async function reviewBusiness(
  profileId: string,
  decision: ReviewDecision,
  adminId: string,
  note: string | null
): Promise<BusinessProfile | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const status = decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'suspended';
    const allowedFrom =
      decision === 'approve' ? ['pending', 'suspended', 'rejected'] : decision === 'reject' ? ['pending'] : ['approved'];
    const { rows } = await client.query<BusinessProfile>(
      `UPDATE business_profiles
       SET status = $2, review_note = $3, reviewed_by = $4, reviewed_at = NOW(), updated_at = NOW()
       WHERE profile_id = $1 AND status = ANY($5::text[])
       RETURNING *`,
      [profileId, status, note, adminId, allowedFrom]
    );
    if (!rows[0]) {
      await client.query('ROLLBACK');
      return null;
    }
    if (decision === 'approve') {
      await client.query(
        `UPDATE profiles SET account_type = 'business', trusted_at = COALESCE(trusted_at, NOW()), updated_at = NOW() WHERE id = $1`,
        [profileId]
      );
    } else if (decision === 'suspend') {
      await client.query(
        `UPDATE profiles SET account_type = 'individual', trusted_at = NULL, updated_at = NOW() WHERE id = $1`,
        [profileId]
      );
    }
    await client.query('COMMIT');
    return rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// ---------------------------------------------------------------------------
// Leads ("Request info")

export const LEADS_PER_MEMBER_PER_DAY = 5;

export interface BusinessLead {
  id: string;
  business_id: string;
  member_id: string;
  member_name: string | null;
  message: string;
  contact_email: string;
  contact_phone: string | null;
  created_at: string;
}

export async function leadsSentToday(memberId: string): Promise<number> {
  const row = await queryOne<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM business_leads WHERE member_id = $1 AND created_at > NOW() - INTERVAL '24 hours'`,
    [memberId]
  );
  return row?.n ?? 0;
}

export async function createLead(lead: {
  business_id: string;
  member_id: string;
  message: string;
  contact_email: string;
  contact_phone: string | null;
}): Promise<{ id: string }> {
  return (await queryOne<{ id: string }>(
    `INSERT INTO business_leads (business_id, member_id, message, contact_email, contact_phone)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [lead.business_id, lead.member_id, lead.message, lead.contact_email, lead.contact_phone]
  ))!;
}

export async function listLeads(businessId: string): Promise<BusinessLead[]> {
  return query<BusinessLead>(
    `SELECT l.*, p.full_name AS member_name
     FROM business_leads l JOIN profiles p ON p.id = l.member_id
     WHERE l.business_id = $1 ORDER BY l.created_at DESC LIMIT 200`,
    [businessId]
  );
}

// ---------------------------------------------------------------------------
// Members' sponsored-email topics

export async function getMarketingTopics(userId: string): Promise<string[]> {
  const row = await queryOne<{ marketing_topics: string[] }>(
    `SELECT marketing_topics FROM notification_preferences WHERE user_id = $1`,
    [userId]
  );
  return row?.marketing_topics ?? [];
}

export async function setMarketingTopics(userId: string, topics: string[]): Promise<string[]> {
  const row = await queryOne<{ marketing_topics: string[] }>(
    `INSERT INTO notification_preferences (user_id, marketing_topics, marketing_consent_at, updated_at)
     VALUES ($1, $2::text[], CASE WHEN cardinality($2::text[]) > 0 THEN NOW() END, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       marketing_topics = EXCLUDED.marketing_topics,
       marketing_consent_at = CASE WHEN cardinality(EXCLUDED.marketing_topics) > 0 THEN NOW() END,
       updated_at = NOW()
     RETURNING marketing_topics`,
    [userId, topics]
  );
  return row?.marketing_topics ?? [];
}

export async function clearMarketingTopics(userId: string): Promise<void> {
  await query(
    `UPDATE notification_preferences SET marketing_topics = '{}', marketing_consent_at = NULL, updated_at = NOW() WHERE user_id = $1`,
    [userId]
  );
}

/** Members opted in to a topic, for a sponsored send. Business accounts are left out. */
export async function listTopicAudience(topic: string): Promise<{ id: string; email: string; full_name: string | null }[]> {
  return query(
    `SELECT p.id, p.email, p.full_name
     FROM notification_preferences np JOIN profiles p ON p.id = np.user_id
     WHERE $1 = ANY(np.marketing_topics) AND p.account_type <> 'business' AND p.email IS NOT NULL`,
    [topic]
  );
}

export async function countTopicAudience(topic: string): Promise<number> {
  const row = await queryOne<{ n: number }>(
    `SELECT COUNT(*)::int AS n
     FROM notification_preferences np JOIN profiles p ON p.id = np.user_id
     WHERE $1 = ANY(np.marketing_topics) AND p.account_type <> 'business'`,
    [topic]
  );
  return row?.n ?? 0;
}

export async function recordSponsoredSend(s: {
  business_id: string;
  topic: string;
  subject: string;
  body: string;
  cta_url: string;
  recipients: number;
  delivered: number;
  sent_by: string;
}): Promise<void> {
  await query(
    `INSERT INTO sponsored_sends (business_id, topic, subject, body, cta_url, recipients, delivered, sent_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [s.business_id, s.topic, s.subject, s.body, s.cta_url, s.recipients, s.delivered, s.sent_by]
  );
}

export async function listAdminIds(): Promise<string[]> {
  const rows = await query<{ id: string }>(`SELECT id FROM profiles WHERE is_admin = TRUE`);
  return rows.map((r) => r.id);
}
