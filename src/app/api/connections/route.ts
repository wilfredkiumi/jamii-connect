export const dynamic = 'force-dynamic';

import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { isBlockedEitherWay } from '@/lib/db/blocks';
import { listConnections, createConnection, respondToConnection, cancelConnection } from '@/lib/db/connections';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { notify } from '@/lib/notifications';
import { getTrustStatus, requestsSentToday } from '@/lib/db/trust';
import { unlockHint } from '@/lib/trust/guard';
import { LIMITED_REQUESTS_PER_DAY, REQUESTS_PER_DAY } from '@/lib/trust/config';

const createSchema = z.object({
  addressee_id: z.string().uuid(),
  message: z.string().max(500).optional(),
});

const respondSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['accepted', 'declined']),
});

export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  return NextResponse.json(await listConnections(auth.profile.id));
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  if (parsed.data.addressee_id === auth.profile.id) {
    return NextResponse.json({ error: 'Cannot connect to yourself' }, { status: 400 });
  }

  // Businesses reach members through their page and "Request info", never by
  // cold connection requests.
  if (auth.profile.account_type === 'business') {
    return NextResponse.json(
      { error: 'Business accounts can’t send connection requests. Members can contact you from your business page.', code: 'business' },
      { status: 403 }
    );
  }

  // New members can connect, but without a note (the spam channel) and only a
  // few a day, until they're trusted.
  const trust = await getTrustStatus(auth.profile);
  const sentToday = await requestsSentToday(auth.profile.id);
  const dailyLimit = trust.trusted ? REQUESTS_PER_DAY : LIMITED_REQUESTS_PER_DAY;
  if (sentToday >= dailyLimit) {
    return NextResponse.json(
      { error: `You’ve sent ${dailyLimit} connection requests today. Try again tomorrow.`, code: 'daily_limit' },
      { status: 429 }
    );
  }
  if (!trust.trusted && parsed.data.message?.trim()) {
    return NextResponse.json(
      { error: `New members can’t add a note to connection requests yet. ${unlockHint(trust)}`, code: 'limited', trust },
      { status: 403 }
    );
  }

  if (await isBlockedEitherWay(auth.profile.id, parsed.data.addressee_id)) {
    return NextResponse.json({ error: 'You can’t connect with this member.', code: 'blocked' }, { status: 403 });
  }

  const connection = await createConnection({
    requester_id: auth.profile.id,
    addressee_id: parsed.data.addressee_id,
    message: parsed.data.message,
  });
  const who = auth.profile.full_name || 'A Jamii member';
  after(() =>
    notify(parsed.data.addressee_id, {
      category: 'connections',
      type: 'connection_request',
      actorId: auth.profile.id,
      title: 'New connection request',
      body: parsed.data.message ? `${who}: ${parsed.data.message.slice(0, 120)}` : `${who} wants to connect with you`,
      url: '/connections',
    })
  );
  return NextResponse.json(connection, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = respondSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  // Ownership is enforced in the UPDATE's WHERE clause; a null result means the
  // request is not this user's to answer, or is no longer pending.
  const connection = await respondToConnection(
    parsed.data.id,
    auth.profile.id,
    parsed.data.status
  );
  if (!connection) {
    return NextResponse.json({ error: 'Connection request not found' }, { status: 404 });
  }
  if (connection.status === 'accepted') {
    const who = auth.profile.full_name || 'A Jamii member';
    after(() =>
      notify(connection.requester_id, {
        category: 'connections',
        type: 'connection_accepted',
        actorId: auth.profile.id,
        title: 'You’re connected',
        body: `${who} accepted your connection request`,
        url: `/profile/${auth.profile.id}`,
      })
    );
  }
  return NextResponse.json(connection);
}

/** Withdraw a request you sent: DELETE /api/connections?id=<connection id>. */
export async function DELETE(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid connection id' }, { status: 400 });
  }
  if (!(await cancelConnection(id, auth.profile.id))) {
    return NextResponse.json({ error: 'Connection request not found' }, { status: 404 });
  }
  return NextResponse.json({ cancelled: true });
}
