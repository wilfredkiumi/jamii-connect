import { afterEach, describe, expect, it, vi } from 'vitest';
import { digestEmail, escapeHtml, inviteEmail, safeName } from '../templates';
import { unsubscribeToken, verifyUnsubscribeToken } from '../unsubscribe';

describe('invite email', () => {
  it('escapes the note and keeps links and junk out of the subject', () => {
    const mail = inviteEmail({ inviterName: 'Win £££ at http://x.y', inviteUrl: 'https://joinjamii.com/invite/ABC', note: '<script>hi</script>' });
    expect(mail.subject).toBe('A friend invited you to Join Jamii');
    expect(mail.html).not.toContain('<script>');
    expect(mail.html).toContain('&lt;script&gt;');
    expect(mail.text).toContain('https://joinjamii.com/invite/ABC');
  });

  it('uses a real name', () => {
    expect(inviteEmail({ inviterName: 'Adwoa Mensah', inviteUrl: 'u' }).subject).toBe('Adwoa Mensah invited you to Join Jamii');
    expect(safeName("N'Golo Kanté")).toBe("N'Golo Kanté");
  });
});

describe('digest email', () => {
  it('only shows sections that have items and includes the unsubscribe link', () => {
    const mail = digestEmail({
      firstName: 'Kofi', intro: 'Hello', people: [{ title: 'Ama', url: 'https://joinjamii.com/profile/1', reason: 'Also from Ghana' }],
      events: [], jobs: [], topics: [], unsubscribeUrl: 'https://joinjamii.com/api/notifications/unsubscribe?u=1&t=x',
    });
    expect(mail.subject).toBe('Kofi, your week on Join Jamii');
    expect(mail.html).toContain('People to meet');
    expect(mail.html).not.toContain('Jobs for you');
    expect(mail.html).toContain(escapeHtml('unsubscribe?u=1&t=x'));
  });
});

describe('unsubscribe tokens', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('verifies only for the member it was made for', () => {
    vi.stubEnv('EMAIL_LINK_SECRET', 'test-secret');
    const t = unsubscribeToken('11111111-1111-1111-1111-111111111111');
    expect(verifyUnsubscribeToken('11111111-1111-1111-1111-111111111111', t)).toBe(true);
    expect(verifyUnsubscribeToken('22222222-2222-2222-2222-222222222222', t)).toBe(false);
    expect(verifyUnsubscribeToken('11111111-1111-1111-1111-111111111111', 'nope')).toBe(false);
  });
});

describe('digestEmail wording', () => {
  const base = { firstName: 'Ada', intro: 'Hi', people: [], events: [], jobs: [], topics: [], unsubscribeUrl: 'https://joinjamii.com/u' };
  it('says weekly by default', () => {
    const m = digestEmail(base);
    expect(m.subject).toBe('Ada, your week on Join Jamii');
    expect(m.html).toContain('You get this weekly');
  });
  it('says daily for daily digests', () => {
    const m = digestEmail({ ...base, frequency: 'daily' });
    expect(m.subject).toBe('Ada, today on Join Jamii');
    expect(m.html).toContain('You get this daily');
  });
});
