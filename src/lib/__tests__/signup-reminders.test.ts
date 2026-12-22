import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  list: vi.fn(),
  resend: vi.fn(),
  last: vi.fn(),
  claim: vi.fn(),
  release: vi.fn(),
  purge: vi.fn(),
  send: vi.fn(),
}));
vi.mock('@/lib/auth/unconfirmed', () => ({ listUnconfirmedSignups: m.list, resendSignupCode: m.resend }));
vi.mock('@/lib/db/signup-reminders', () => ({
  lastReminders: m.last,
  claimReminder: m.claim,
  releaseReminder: m.release,
  purgeOldReminders: m.purge,
}));
vi.mock('@/lib/email/send', () => ({ sendEmail: m.send }));

import { reminderDue, runSignupReminders } from '../signup-reminders';
import { signupReminderEmail } from '../email/templates';

const at = (s: string) => new Date(s);
const now = at('2027-01-10T08:30:00Z');
const user = (sub: string, createdAt = at('2027-01-09T12:00:00Z')) => ({
  sub, username: sub, email: `${sub}@example.com`, firstName: 'Ama', createdAt,
});

describe('reminderDue', () => {
  it('waits until the next morning', () => {
    expect(reminderDue(at('2027-01-10T07:00:00Z'), undefined, now)).toBeNull();
    expect(reminderDue(at('2027-01-09T19:00:00Z'), undefined, now)).toBe(1);
  });

  it('sends the second three days after the first, then stops', () => {
    const created = at('2027-01-06T12:00:00Z');
    expect(reminderDue(created, { step: 1, sentAt: at('2027-01-08T08:30:00Z') }, now)).toBeNull();
    expect(reminderDue(created, { step: 1, sentAt: at('2027-01-07T08:31:00Z') }, now)).toBe(2);
    expect(reminderDue(created, { step: 2, sentAt: at('2027-01-01T08:30:00Z') }, now)).toBeNull();
  });

  it('leaves out old sign-ups and those already emailed by hand', () => {
    expect(reminderDue(at('2026-12-25T08:00:00Z'), undefined, now)).toBeNull();
    expect(reminderDue(at('2026-12-20T18:00:00Z'), undefined, at('2026-12-23T08:30:00Z'))).toBeNull();
  });
});

describe('runSignupReminders', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    m.last.mockResolvedValue(new Map());
    m.claim.mockResolvedValue(true);
    m.resend.mockResolvedValue(true);
    m.send.mockResolvedValue(true);
  });

  it('sends a code, then the note from Wilfred', async () => {
    m.list.mockResolvedValue([user('a')]);
    expect(await runSignupReminders(now)).toMatchObject({ due: 1, sent: 1 });
    expect(m.resend.mock.invocationCallOrder[0]).toBeLessThan(m.send.mock.invocationCallOrder[0]);
    expect(m.send.mock.calls[0][0]).toMatchObject({ to: 'a@example.com', from: expect.stringContaining('wilfred@joinjamii.com') });
  });

  it('does nothing if another run has the reminder', async () => {
    m.list.mockResolvedValue([user('a')]);
    m.claim.mockResolvedValue(false);
    expect(await runSignupReminders(now)).toMatchObject({ sent: 0, already_claimed: 1 });
    expect(m.resend).not.toHaveBeenCalled();
  });

  it('skips the note if they confirmed in the meantime', async () => {
    m.list.mockResolvedValue([user('a')]);
    m.resend.mockResolvedValue(false);
    expect(await runSignupReminders(now)).toMatchObject({ already_confirmed: 1 });
    expect(m.send).not.toHaveBeenCalled();
  });

  it('retries tomorrow after a failure, and stops after three', async () => {
    m.list.mockResolvedValue(['a', 'b', 'c', 'd'].map((s) => user(s)));
    m.resend.mockRejectedValueOnce(new Error('LimitExceeded'));
    m.send.mockResolvedValue(false);
    expect(await runSignupReminders(now)).toMatchObject({ due: 4, failed: 3 });
    expect(m.release.mock.calls).toEqual([['a', 1], ['b', 1], ['c', 1]]);
  });

  it('sends at most 20 a run, oldest first', async () => {
    m.list.mockResolvedValue(
      Array.from({ length: 25 }, (_, i) => user(`u${i}`, new Date(at('2027-01-09T12:00:00Z').getTime() - i * 60_000)))
    );
    expect(await runSignupReminders(now)).toMatchObject({ due: 25, sent: 20 });
    expect(m.resend.mock.calls[0][0]).toBe('u24');
  });
});

describe('signupReminderEmail', () => {
  it('drops junk names and links to the verify page', () => {
    const mail = signupReminderEmail({ firstName: '<b>Win</b> http://x.y', last: false });
    expect(mail.subject).toBe('You’re one step from joining Jamii');
    expect(mail.html).not.toContain('x.y');
    expect(mail.html).toContain('href="https://joinjamii.com/verify-email"');
  });

  it('says when it is the last one', () => {
    expect(signupReminderEmail({ firstName: 'Ama', last: true }).text).toContain('last reminder');
    expect(signupReminderEmail({ firstName: 'Ama', last: false }).text).not.toContain('last reminder');
  });
});
