import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ getAuthenticatedUser: vi.fn() }));
const db = vi.hoisted(() => ({ setAttendance: vi.fn() }));
vi.mock('@/lib/auth/verify-token', () => auth);
vi.mock('@/lib/db/events', () => db);

import { DELETE, POST } from '../route';

const ID = '7d3f0c1e-2b4a-4c1d-9e8f-0a1b2c3d4e5f';
const call = (handler: typeof POST, id = ID) => handler(new Request('http://x'), { params: Promise.resolve({ id }) });

describe('/api/events/[id]/attend', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.getAuthenticatedUser.mockResolvedValue({ cognitoSub: 's', profile: { id: 'p1' } });
  });

  it('needs a signed-in member', async () => {
    auth.getAuthenticatedUser.mockResolvedValue(null);
    expect((await call(POST)).status).toBe(401);
    expect(db.setAttendance).not.toHaveBeenCalled();
  });

  it('RSVPs and returns the new count', async () => {
    db.setAttendance.mockResolvedValue({ ok: true, attending: true, current_attendees: 12 });
    const res = await call(POST);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ attending: true, current_attendees: 12 });
    expect(db.setAttendance).toHaveBeenCalledWith(ID, 'p1', true);
  });

  it('cancels an RSVP', async () => {
    db.setAttendance.mockResolvedValue({ ok: true, attending: false, current_attendees: 11 });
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
