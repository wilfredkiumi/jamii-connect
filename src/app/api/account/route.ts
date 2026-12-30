export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { accountDeletionBlockers, deleteAccount } from '@/lib/db/account';
import { deletePhotos } from '@/lib/photos';
import { refreshShopPages } from '@/lib/shop-pages';

/**
 * Erase the signed-in member's data (UK GDPR Article 17). The client then
 * deletes the Cognito identity with the member's own session, which also
 * signs them out.
 *
 * Body must be { "confirm": "DELETE" } so a stray request cannot erase an account.
 */
export async function DELETE(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (body?.confirm !== 'DELETE') {
    return NextResponse.json({ error: 'Type DELETE to confirm' }, { status: 400 });
  }

  const blockers = await accountDeletionBlockers(auth.profile.id);
  if (blockers.length > 0) {
    return NextResponse.json({ error: blockers[0], blockers }, { status: 409 });
  }

  const photos = await deleteAccount(auth.profile.id);
  refreshShopPages(); // before the photos, in case removing those fails
  await deletePhotos(photos);
  return NextResponse.json({ deleted: true });
}
