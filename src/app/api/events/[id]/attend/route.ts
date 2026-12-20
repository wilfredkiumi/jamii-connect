export const dynamic = 'force-dynamic';

import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { setAttendance } from '@/lib/db/events';
import { notify } from '@/lib/notifications';

const REFUSED = {
  not_found: { status: 404, error: 'Event not found' },
  paid: { status: 400, error: 'This is a paid event. Book your place with the organiser.' },
  closed: { status: 409, error: 'This event has already started' },
  full: { status: 409, error: 'This event is full' },
} as const;

async function respond(params: Promise<{ id: string }>, attending: boolean) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: REFUSED.not_found.error }, { status: 404 });
  }
  const result = await setAttendance(id, auth.profile.id, attending);
  if (!result.ok) {
    const refused = REFUSED[result.reason];
    return NextResponse.json({ error: refused.error }, { status: refused.status });
  }
  // Tell the organiser, once, after the response has gone.
  if (result.newly_attending && result.event.created_by !== auth.profile.id) {
    const who = auth.profile.full_name || 'A Jamii member';
    after(() =>
      notify(result.event.created_by, {
        category: 'events',
        type: 'event_rsvp',
        actorId: auth.profile.id,
        title: `${who} is going`,
        body: `${result.event.title} · ${result.current_attendees} going`,
        url: `/events/${id}`,
      })
    );
  }
  return NextResponse.json({ attending: result.attending, current_attendees: result.current_attendees });
}

/** RSVP: the signed-in member is going to this free event. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return respond(params, true);
}

/** Cancel the RSVP. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return respond(params, false);
}
