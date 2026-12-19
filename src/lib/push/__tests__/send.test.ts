import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ deviceTokens: vi.fn(), removeTokens: vi.fn() }));
vi.mock('@/lib/db/push', () => db);

import { notifyMember } from '../send';

const msg = { title: 'Hi', body: 'There', url: '/connections' };

describe('notifyMember', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends nothing when the member has no phones registered', async () => {
    db.deviceTokens.mockResolvedValue([]);
    await notifyMember('p1', msg);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends one message per phone and drops tokens Expo no longer recognises', async () => {
    db.deviceTokens.mockResolvedValue(['ExponentPushToken[aaaaaaaaaa]', 'ExponentPushToken[bbbbbbbbbb]']);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [{ status: 'ok' }, { status: 'error', details: { error: 'DeviceNotRegistered' } }] }),
    });
    await notifyMember('p1', msg);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toHaveLength(2);
    expect(body[0]).toMatchObject({ to: 'ExponentPushToken[aaaaaaaaaa]', title: 'Hi', data: { url: '/connections' } });
    expect(db.removeTokens).toHaveBeenCalledWith(['ExponentPushToken[bbbbbbbbbb]']);
  });

  it('never throws, so a push failure cannot fail the request that caused it', async () => {
    db.deviceTokens.mockRejectedValue(new Error('db down'));
    await expect(notifyMember('p1', msg)).resolves.toBeUndefined();
  });
});
