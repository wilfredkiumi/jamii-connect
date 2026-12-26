import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  auth: vi.fn(), count: vi.fn(), list: vi.fn(), start: vi.fn(), finish: vi.fn(), send: vi.fn(),
}));
vi.mock('@/lib/auth/verify-token', () => ({ getAuthenticatedUser: m.auth }));
vi.mock('@/lib/db/news', () => ({
  countNewsAudience: m.count, listNewsAudience: m.list, startNewsSend: m.start, finishNewsSend: m.finish,
}));
vi.mock('@/lib/email/send', () => ({ emailEnabled: () => true, sendEmail: m.send }));

import { POST } from '../route';

const mail = { subject: 'New on Join Jamii', body: 'Events are now open in Birmingham.', cta_url: null, cta_label: null };
const post = (body: object) => POST(new Request('http://x', { method: 'POST', body: JSON.stringify(body) }));

beforeEach(() => {
  vi.resetAllMocks();
  process.env.EMAIL_LINK_SECRET = 'test';
  m.auth.mockResolvedValue({ profile: { id: 'admin', email: 'admin@example.com', is_admin: true } });
  m.list.mockResolvedValue([{ id: 'a', email: 'a@example.com' }, { id: 'b', email: 'b@example.com' }]);
  m.start.mockResolvedValue('send-1');
  m.send.mockResolvedValue(true);
});

describe('admin news emails', () => {
  it('refuses members who are not admins', async () => {
    m.auth.mockResolvedValue({ profile: { id: 'x', email: 'x@example.com', is_admin: false } });
    expect((await post({ ...mail, mode: 'send' })).status).toBe(403);
    expect(m.send).not.toHaveBeenCalled();
  });

  it('sends a test only to the admin', async () => {
    await post({ ...mail, mode: 'test' });
    expect(m.send.mock.calls.map(([x]) => x.to)).toEqual(['admin@example.com']);
    expect(m.start).not.toHaveBeenCalled();
  });

  it('gives every member their own unsubscribe link and records the result', async () => {
    m.send.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    expect(await (await post({ ...mail, mode: 'send' })).json()).toEqual({ recipients: 2, delivered: 1 });
    const [a, b] = m.send.mock.calls.map(([x]) => x);
    expect(a.unsubscribeUrl).toMatch(/u=a&t=.+&k=news$/);
    expect(b.unsubscribeUrl).toMatch(/u=b&t=.+&k=news$/);
    expect(a.text).toContain(a.unsubscribeUrl);
    expect(m.finish).toHaveBeenCalledWith('send-1', 1);
  });

  it('does not send the same subject twice in a day', async () => {
    m.start.mockResolvedValue(null);
    expect((await post({ ...mail, mode: 'send' })).status).toBe(409);
    expect(m.send).not.toHaveBeenCalled();
  });
});
