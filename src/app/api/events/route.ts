export const dynamic = 'force-dynamic';

import { pageLimit, pageOffset } from '@/lib/api/pagination';
import { parseBody, eventCreateSchema } from '@/lib/validation/schemas';
import { NextRequest, NextResponse } from 'next/server';
import { listEvents, createEvent } from '@/lib/db/events';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { flagForReview, refusal, screenContent } from '@/lib/ai/moderation';
import { requireDiasporaLister } from '@/lib/trust/guard';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  // Signed-in readers see which events they're going to.
  const auth = await getAuthenticatedUser().catch(() => null);

  const events = await listEvents({
    limit: pageLimit(searchParams.get('limit')),
    offset: pageOffset(searchParams.get('offset')),
    q: searchParams.get('q') || undefined,
    event_type: searchParams.get('event_type') || undefined,
    country: searchParams.get('country') || undefined,
    is_free: searchParams.get('is_free') === 'true' ? true : undefined,
    upcoming_only: searchParams.get('past') !== 'true',
    viewer_id: auth?.profile.id,
  });

  return NextResponse.json(events);
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const limited = await requireDiasporaLister(auth.profile, 'create events');
  if (limited) return limited;

  const parsed = await parseBody(request, eventCreateSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const d = parsed.data;
  const screen = await screenContent('event listing', `${d.title}\n\n${d.description}`);
  const blocked = refusal(screen);
  if (blocked) return blocked;
  const event = await createEvent({
    ...d,
    image_url: d.image_url ?? null,
    end_date: d.end_date ?? null,
    location: d.location ?? null,
    country: d.country ?? null,
    price: d.is_free ? null : d.price ?? null,
    max_attendees: d.max_attendees ?? null,
    registration_url: d.registration_url ?? null,
    created_by: auth.profile.id,
  });
  await flagForReview(screen, 'event', event.id);
  return NextResponse.json(event, { status: 201 });
}
