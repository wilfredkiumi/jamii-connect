import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ getAuthenticatedUser: vi.fn() }));
const db = vi.hoisted(() => ({ registerDevice: vi.fn(), unregisterDevice: vi.fn() }));
vi.mock('@/lib/auth/verify-token', () => auth);
vi.mock('@/lib/db/push', () => db);

import { DELETE, POST } from '../route';

const TOKEN = 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]';
const req = (body: unknown) => new Request('http://x', { method: 'POST', body: JSON.stringify(body) });

describe('/api/devices', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.getAuthenticatedUser.mockResolvedValue({ cognitoSub: 's', profile: { id: 'p1' } });
  });

  it('registers the phone for the signed-in member', async () => {
    expect((await POST(req({ token: TOKEN, platform: 'ios' }))).status).toBe(200);
    expect(db.registerDevice).toHaveBeenCalledWith('p1', TOKEN, 'ios');
  });

  it('rejects anything that is not an Expo push token', async () => {
    expect((await POST(req({ token: 'https://evil.example', platform: 'ios' }))).status).toBe(400);
    expect(db.registerDevice).not.toHaveBeenCalled();
  });

  it('needs a signed-in member', async () => {
    auth.getAuthenticatedUser.mockResolvedValue(null);
    expect((await POST(req({ token: TOKEN, platform: 'android' }))).status).toBe(401);
  });

  it('removes the phone on sign-out', async () => {
    expect((await DELETE(req({ token: TOKEN }))).status).toBe(200);
    expect(db.unregisterDevice).toHaveBeenCalledWith('p1', TOKEN);
  });
});
