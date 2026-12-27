export const dynamic = 'force-dynamic';

import { after, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { listAdminIds } from '@/lib/db/business';
import { createSuggestion, listDirectoryShops } from '@/lib/db/shops';
import { notify } from '@/lib/notifications';
import { pageAddress } from '@/lib/shops';
import { parseBody, shopSuggestionSchema } from '@/lib/validation/schemas';

/** Suggests a shop for the directory. It shows once an admin has checked it. */
export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const parsed = await parseBody(request, shopSuggestionSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const result = await createSuggestion(auth.profile.id, parsed.data);
  if (!result.ok) {
    if (result.reason === 'too_many') {
      return NextResponse.json(
        { error: 'You have 10 suggestions waiting for us to check. Please wait for those first.' },
        { status: 409 }
      );
    }
    const { shop } = result;
    return NextResponse.json(
      {
        error: `${shop.name} is already listed.`,
        url: pageAddress({ name: shop.city, country: shop.country }, await listDirectoryShops()),
      },
      { status: 409 }
    );
  }

  after(async () => {
    for (const adminId of await listAdminIds()) {
      await notify(adminId, {
        category: 'system',
        type: 'shop_suggestion',
        actorId: auth.profile.id,
        title: `Shop suggested: ${parsed.data.name}`,
        body: `${parsed.data.town}, ${parsed.data.country}`,
        url: '/admin/shops',
      });
    }
  });
  return NextResponse.json({ ok: true }, { status: 201 });
}
