export const dynamic = 'force-dynamic';

import { after, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { listAdminIds } from '@/lib/db/business';
import { createClaim, getDirectoryShop, getOwnClaim } from '@/lib/db/shops';
import { notify } from '@/lib/notifications';
import { parseBody, shopClaimSchema } from '@/lib/validation/schemas';

const ERRORS = {
  taken: 'This shop has already been claimed. Contact us if that’s wrong.',
  already_pending: 'You’ve already claimed this shop. We’re checking it.',
  too_many: 'You have 3 claims waiting for us to check. Please wait for those first.',
} as const;

type Context = { params: Promise<{ slug: string }> };

/** The signed-in member's own claim on this shop, if any. */
export async function GET(_request: Request, { params }: Context) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const shop = await getDirectoryShop((await params).slug);
  if (!shop) return NextResponse.json({ error: 'Shop not found' }, { status: 404 });
  const claim = await getOwnClaim(shop.id, auth.profile.id);
  return NextResponse.json({ claim: claim && { status: claim.status, review_note: claim.review_note } });
}

/** Claims the shop. Nothing changes on the site until an admin approves it. */
export async function POST(request: Request, { params }: Context) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const parsed = await parseBody(request, shopClaimSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const shop = await getDirectoryShop((await params).slug);
  if (!shop) return NextResponse.json({ error: 'Shop not found' }, { status: 404 });

  const result = await createClaim(shop, auth.profile.id, parsed.data);
  if (!result.ok) return NextResponse.json({ error: ERRORS[result.reason], reason: result.reason }, { status: 409 });

  after(async () => {
    for (const adminId of await listAdminIds()) {
      await notify(adminId, {
        category: 'system',
        type: 'shop_claim',
        actorId: auth.profile.id,
        title: `Shop claim to check: ${shop.name}`,
        body: `${shop.town}, ${shop.postcode}`,
        url: '/admin/shops',
      });
    }
  });
  return NextResponse.json({ claim: { status: 'pending', review_note: null } }, { status: 201 });
}
