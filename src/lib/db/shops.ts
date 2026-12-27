import pool, { query, queryOne } from './index';
import { SHOP_CATEGORY, shopAddress, type DirectoryShop } from '@/lib/shops';

const SHOP_COLUMNS = `id, slug, name, street, town, city, postcode, country, phone, website, is_butcher, status, service_id`;

export async function listDirectoryShops(): Promise<DirectoryShop[]> {
  return query<DirectoryShop>(
    `SELECT ${SHOP_COLUMNS} FROM directory_shops WHERE status <> 'hidden' ORDER BY postcode, name`
  );
}

export async function getDirectoryShop(slug: string): Promise<DirectoryShop | null> {
  return queryOne<DirectoryShop>(`SELECT ${SHOP_COLUMNS} FROM directory_shops WHERE slug = $1 AND status <> 'hidden'`, [
    slug,
  ]);
}

// ---------------------------------------------------------------------------
// Claims

export type ClaimStatus = 'pending' | 'approved' | 'rejected';

export interface ShopClaim {
  id: string;
  shop_id: string;
  profile_id: string;
  role: 'owner' | 'manager' | 'staff';
  contact_phone: string;
  proof: string;
  description: string;
  status: ClaimStatus;
  review_note: string | null;
  created_at: string;
}

export const MAX_PENDING_CLAIMS = 3;

/** The member's latest claim on a shop. */
export async function getOwnClaim(shopId: string, profileId: string): Promise<ShopClaim | null> {
  return queryOne<ShopClaim>(
    `SELECT id, shop_id, profile_id, role, contact_phone, proof, description, status, review_note, created_at
     FROM shop_claims WHERE shop_id = $1 AND profile_id = $2 ORDER BY created_at DESC LIMIT 1`,
    [shopId, profileId]
  );
}

export type ClaimInput = Pick<ShopClaim, 'role' | 'contact_phone' | 'proof' | 'description'>;

export type CreateClaimResult =
  | { ok: true; claim: ShopClaim }
  | { ok: false; reason: 'taken' | 'already_pending' | 'too_many' };

export async function createClaim(shop: DirectoryShop, profileId: string, input: ClaimInput): Promise<CreateClaimResult> {
  if (shop.status !== 'listed') return { ok: false, reason: 'taken' };
  const pending = await query<{ shop_id: string }>(
    `SELECT shop_id FROM shop_claims WHERE profile_id = $1 AND status = 'pending'`,
    [profileId]
  );
  if (pending.some((c) => c.shop_id === shop.id)) return { ok: false, reason: 'already_pending' };
  if (pending.length >= MAX_PENDING_CLAIMS) return { ok: false, reason: 'too_many' };

  const claim = await queryOne<ShopClaim>(
    `INSERT INTO shop_claims (shop_id, profile_id, role, contact_phone, proof, description)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (shop_id, profile_id) WHERE status = 'pending' DO NOTHING
     RETURNING id, shop_id, profile_id, role, contact_phone, proof, description, status, review_note, created_at`,
    [shop.id, profileId, input.role, input.contact_phone, input.proof, input.description]
  );
  return claim ? { ok: true, claim } : { ok: false, reason: 'already_pending' };
}

// ---------------------------------------------------------------------------
// Admin

export interface ClaimForReview extends ShopClaim {
  shop: DirectoryShop;
  account_name: string | null;
  account_email: string;
  account_country: string | null;
  account_created_at: string;
}

export async function listClaims(status: ClaimStatus): Promise<ClaimForReview[]> {
  return query<ClaimForReview>(
    `SELECT c.id, c.shop_id, c.profile_id, c.role, c.contact_phone, c.proof, c.description, c.status,
            c.review_note, c.created_at, to_jsonb(s) AS shop,
            p.full_name AS account_name, p.email AS account_email, p.country AS account_country,
            p.created_at AS account_created_at
     FROM shop_claims c
     JOIN directory_shops s ON s.id = c.shop_id
     JOIN profiles p ON p.id = c.profile_id
     WHERE c.status = $1
     ORDER BY c.created_at DESC LIMIT 200`,
    [status]
  );
}

export interface ReviewedClaim {
  profile_id: string;
  shop_name: string;
  shop_slug: string;
  service_id: string | null;
  /** Other members whose pending claims closed because this one was approved. */
  also_rejected: string[];
}

/**
 * Approving gives the claimant a normal listing in "Shops & Groceries", which
 * they manage from My listings, and takes the shop out of the directory. An
 * admin has checked them, so the usual listing rules don't apply here.
 */
export async function reviewClaim(
  claimId: string,
  decision: 'approve' | 'reject',
  adminId: string,
  note: string | null
): Promise<ReviewedClaim | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Locks the shop as well, so two claims on it can't both be approved.
    const { rows } = await client.query<ShopClaim & { shop: DirectoryShop }>(
      `SELECT c.*, to_jsonb(s) AS shop
       FROM shop_claims c JOIN directory_shops s ON s.id = c.shop_id
       WHERE c.id = $1 AND c.status = 'pending' FOR UPDATE`,
      [claimId]
    );
    const claim = rows[0];
    if (!claim || (decision === 'approve' && claim.shop.status !== 'listed')) {
      await client.query('ROLLBACK');
      return null;
    }
    const { shop } = claim;
    let serviceId: string | null = null;
    let alsoRejected: string[] = [];

    if (decision === 'approve') {
      const service = await client.query<{ id: string }>(
        `INSERT INTO services (provider_id, service_name, category, country, description, contact_phone, website, location)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        [
          claim.profile_id, shop.name, SHOP_CATEGORY, shop.country, claim.description,
          shop.phone, shop.website, shopAddress(shop),
        ]
      );
      serviceId = service.rows[0].id;
      await client.query(
        `UPDATE directory_shops SET status = 'claimed', service_id = $2, updated_at = NOW() WHERE id = $1`,
        [shop.id, serviceId]
      );
      const others = await client.query<{ profile_id: string }>(
        `UPDATE shop_claims
         SET status = 'rejected', review_note = 'Someone else has shown that they run this shop.',
             reviewed_by = $3, reviewed_at = NOW()
         WHERE shop_id = $1 AND id <> $2 AND status = 'pending' RETURNING profile_id`,
        [shop.id, claimId, adminId]
      );
      alsoRejected = others.rows.map((r) => r.profile_id);
    }
    await client.query(
      `UPDATE shop_claims SET status = $2, review_note = $3, reviewed_by = $4, reviewed_at = NOW() WHERE id = $1`,
      [claimId, decision === 'approve' ? 'approved' : 'rejected', note, adminId]
    );
    await client.query('COMMIT');
    return {
      profile_id: claim.profile_id,
      shop_name: shop.name,
      shop_slug: shop.slug,
      service_id: serviceId,
      also_rejected: alsoRejected,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/** For the admin page: find a shop by name, town or postcode, hidden ones included. */
export async function searchDirectoryShops(q: string): Promise<DirectoryShop[]> {
  return query<DirectoryShop>(
    `SELECT ${SHOP_COLUMNS} FROM directory_shops
     WHERE name ILIKE $1 OR town ILIKE $1 OR city ILIKE $1 OR postcode ILIKE $1
     ORDER BY name LIMIT 30`,
    [`%${q}%`]
  );
}

/**
 * Hides a shop that has closed or asked to come off, or puts it back. A claimed
 * shop can only go back once its owner's listing is gone.
 */
export async function setShopHidden(id: string, hidden: boolean): Promise<DirectoryShop | null> {
  return queryOne<DirectoryShop>(
    `UPDATE directory_shops SET status = $2, updated_at = NOW()
     WHERE id = $1 AND service_id IS NULL AND ($2 = 'listed' OR status = 'listed')
     RETURNING ${SHOP_COLUMNS}`,
    [id, hidden ? 'hidden' : 'listed']
  );
}
