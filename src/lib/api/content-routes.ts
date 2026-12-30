import { NextResponse } from 'next/server';
import type { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { deleteContent, updateOwnedContent, type ContentType } from '@/lib/db/moderation';
import { refreshShopPages } from '@/lib/shop-pages';
import { parseBody } from '@/lib/validation/schemas';

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** DELETE handler body shared by every [id] route: owner or moderator only. */
export async function handleDelete(type: Exclude<ContentType, 'profile'>, id: string) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const result = await deleteContent(type, id, {
    id: auth.profile.id,
    is_admin: Boolean(auth.profile.is_admin),
  });
  switch (result) {
    case 'deleted':
      if (type === 'service') refreshShopPages();
      return NextResponse.json({ deleted: true });
    case 'not_found':
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    case 'forbidden':
      return NextResponse.json({ error: 'You can only delete your own content' }, { status: 403 });
    case 'has_tickets':
      return NextResponse.json(
        { error: 'This event has sold tickets. Refund them before deleting the event.' },
        { status: 409 }
      );
  }
}

/** PATCH handler body: owner only, fields limited by the given schema. */
export async function handleUpdate<S extends z.ZodTypeAny>(
  type: 'post' | 'job' | 'event' | 'service',
  id: string,
  request: Request,
  schema: S
) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const parsed = await parseBody(request, schema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const result = await updateOwnedContent(type, id, auth.profile.id, parsed.data as Record<string, unknown>);
  if (result === 'not_found') return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (result === 'forbidden') {
    return NextResponse.json({ error: 'You can only edit your own content' }, { status: 403 });
  }
  if (type === 'service') refreshShopPages();
  return NextResponse.json(result);
}
