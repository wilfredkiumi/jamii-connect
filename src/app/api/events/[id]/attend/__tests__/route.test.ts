import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ getAuthenticatedUser: vi.fn() }));
const db = vi.hoisted(() => ({ setAttendance: vi.fn() }));
const push = vi.hoisted(() => ({ notify: vi.fn() }));
vi.mock('@/lib/auth/verify-token', () => auth);
vi.mock('@/lib/db/events', () => db);
vi.mock('@/lib/notifications', () => push);
// Outside a real request, run after() work straight away.
vi.mock('next/server', async (original) => ({ ...(await original<typeof import('next/server')>()), after: (fn: () => unknown) => fn() }));

import { DELETE, POST } from '../route';

const ID = '7d3f0c1e-2b4a-4c1d-9e8f-0a1b2c3d4e5f';
const call = (handler: typeof POST, id = ID) => handler(new Request('http://x'), { params: Promise.resolve({ id }) });

describe('/api/events/[id]/attend', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.getAuthenticatedUser.mockResolvedValue({ cognitoSub: 's', profile: { id: 'p1', full_name: 'Amara' } });
  });

  it('needs a signed-in member', async () => {
    auth.getAuthenticatedUser.mockResolvedValue(null);
    expect((await call(POST)).status).toBe(401);
    expect(db.setAttendance).not.toHaveBeenCalled();
  });

  const event = { title: 'Founders meetup', created_by: 'org1' };

  it('RSVPs, returns the new count and tells the organiser', async () => {
    db.setAttendance.mockResolvedValue({ ok: true, attending: true, current_attendees: 12, newly_attending: true, event });
    const res = await call(POST);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ attending: true, current_attendees: 12 });
    expect(db.setAttendance).toHaveBeenCalledWith(ID, 'p1', true);
    expect(push.notify).toHaveBeenCalledWith('org1', {
      category: 'events',
      type: 'event_rsvp',
      actorId: 'p1',
      title: 'Amara is going',
      body: 'Founders meetup · 12 going',
      url: `/events/${ID}`,
    });
  });

  it('does not notify again on a repeat tap, or when organisers RSVP to their own event', async () => {
    db.setAttendance.mockResolvedValue({ ok: true, attending: true, current_attendees: 12, newly_attending: false, event });
    await call(POST);
    db.setAttendance.mockResolvedValue({ ok: true, attending: true, current_attendees: 13, newly_attending: true, event: { ...event, created_by: 'p1' } });
    await call(POST);
    expect(push.notify).not.toHaveBeenCalled();
  });

  it('cancels an RSVP', async () => {
    db.setAttendance.mockResolvedValue({ ok: true, attending: false, current_attendees: 11, newly_attending: false, event });
    expect((await call(DELETE)).status).toBe(200);
    expect(db.setAttendance).toHaveBeenCalledWith(ID, 'p1', false);
  });

  it('refuses a full event with 409', async () => {
    db.setAttendance.mockResolvedValue({ ok: false, reason: 'full' });
    const res = await call(POST);
    expect(res.status).toBe(409);
    await expect(res.json()).resolves.toEqual({ error: 'This event is full' });
  });

  it('treats a malformed id as not found without touching the database', async () => {
    expect((await call(POST, 'not-a-uuid')).status).toBe(404);
    expect(db.setAttendance).not.toHaveBeenCalled();
  });
});
