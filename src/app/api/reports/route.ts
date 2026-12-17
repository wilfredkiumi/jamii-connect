export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { createReport, getContentOwner } from '@/lib/db/moderation';
import { parseBody, reportSchema } from '@/lib/validation/schemas';

/** A member flags a post, listing, forum message or profile for moderator review. */
export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Please log in to report content' }, { status: 401 });

  const parsed = await parseBody(request, reportSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const owner = await getContentOwner(parsed.data.content_type, parsed.data.content_id);
  if (owner === undefined) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await createReport({ ...parsed.data, reporter_id: auth.profile.id });
  return NextResponse.json({ reported: true }, { status: 201 });
}
