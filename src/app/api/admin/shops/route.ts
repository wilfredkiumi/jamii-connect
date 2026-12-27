export const dynamic = 'force-dynamic';

import { after, NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { listClaims, reviewClaim, searchDirectoryShops, setShopHidden, type ClaimStatus } from '@/lib/db/shops';
import { notify } from '@/lib/notifications';

async function requireAdmin() {
  const auth = await getAuthenticatedUser();
  if (!auth) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!auth.profile.is_admin) return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  return { auth };
}

const STATUSES: ClaimStatus[] = ['pending', 'approved', 'rejected'];

/** `?q=` searches the directory; otherwise lists claims by `?status=`. */
export async function GET(request: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;
  const q = request.nextUrl.searchParams.get('q')?.trim();
  if (q) return NextResponse.json({ shops: await searchDirectoryShops(q) });
  const raw = request.nextUrl.searchParams.get('status') as ClaimStatus | null;
  return NextResponse.json({ claims: await listClaims(raw && STATUSES.includes(raw) ? raw : 'pending') });
}

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('approve'), claim_id: z.string().uuid() }),
  z.object({ action: z.literal('reject'), claim_id: z.string().uuid(), note: z.string().trim().min(3).max(500) }),
  z.object({ action: z.literal('hide'), shop_id: z.string().uuid() }),
  z.object({ action: z.literal('show'), shop_id: z.string().uuid() }),
]);

export async function PATCH(request: Request) {
  const { auth, error } = await requireAdmin();
  if (error) return error;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  const body = parsed.data;

  if (body.action === 'hide' || body.action === 'show') {
    const shop = await setShopHidden(body.shop_id, body.action === 'hide');
    if (!shop) return NextResponse.json({ error: 'That shop has an owner’s listing, so change the listing instead.' }, { status: 409 });
    return NextResponse.json({ shop });
  }

  const note = body.action === 'reject' ? body.note : null;
  const result = await reviewClaim(body.claim_id, body.action, auth.profile.id, note);
  if (!result) return NextResponse.json({ error: 'That claim has already been decided.' }, { status: 409 });

  after(async () => {
    const claimUrl = `/services/african-shops/claim/${result.shop_slug}`;
    await notify(
      result.profile_id,
      body.action === 'approve'
        ? {
            category: 'system',
            type: 'shop_claim_approve',
            title: `${result.shop_name} is yours to manage`,
            body: 'Check the details and add anything that’s missing.',
            url: `/services/${result.service_id}`,
          }
        : {
            category: 'system',
            type: 'shop_claim_reject',
            title: `We couldn’t confirm your claim on ${result.shop_name}`,
            body: note ?? '',
            url: claimUrl,
          }
    );
    for (const id of result.also_rejected) {
      await notify(id, {
        category: 'system',
        type: 'shop_claim_reject',
        title: `Your claim on ${result.shop_name} was closed`,
        body: 'Someone else has shown that they run this shop. Contact us if that’s wrong.',
        url: claimUrl,
      });
    }
  });
  return NextResponse.json({ ok: true, service_id: result.service_id });
}
