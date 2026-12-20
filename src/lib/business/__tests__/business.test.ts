import { describe, expect, it } from 'vitest';
import { checkWorkEmail, domainFromWebsite, isFreeEmailDomain } from '../config';
import { sponsoredEmail } from '@/lib/email/templates';

describe('domainFromWebsite', () => {
  it('normalises websites to a bare domain', () => {
    expect(domainFromWebsite('https://www.EquityBank.co.ke/diaspora')).toBe('equitybank.co.ke');
    expect(domainFromWebsite('equitybank.co.ke')).toBe('equitybank.co.ke');
  });
  it('rejects things that are not websites', () => {
    expect(domainFromWebsite('localhost')).toBeNull();
    expect(domainFromWebsite('http://10.0.0.1')).toBeNull();
    expect(domainFromWebsite('not a site')).toBeNull();
  });
});

describe('checkWorkEmail', () => {
  it('accepts an email on the website domain or a subdomain', () => {
    expect(checkWorkEmail('diaspora@equitybank.co.ke', 'https://equitybank.co.ke')).toEqual({ ok: true, domain: 'equitybank.co.ke' });
    expect(checkWorkEmail('jane@uk.equitybank.co.ke', 'www.equitybank.co.ke')).toEqual({ ok: true, domain: 'equitybank.co.ke' });
  });
  it('refuses free email providers', () => {
    expect(checkWorkEmail('equitybank@gmail.com', 'equitybank.co.ke')).toEqual({ ok: false, reason: 'free_email' });
    expect(checkWorkEmail('me@gmail.com', 'gmail.com')).toEqual({ ok: false, reason: 'free_email' });
    expect(isFreeEmailDomain('Outlook.com')).toBe(true);
  });
  it('refuses an email on another domain, including look-alikes', () => {
    expect(checkWorkEmail('jane@equitybank-promo.com', 'equitybank.co.ke')).toEqual({ ok: false, reason: 'domain_mismatch' });
    expect(checkWorkEmail('jane@notequitybank.co.ke', 'equitybank.co.ke')).toEqual({ ok: false, reason: 'domain_mismatch' });
  });
});

describe('sponsoredEmail', () => {
  it('labels the email as sponsored, escapes content and includes the opt-out', () => {
    const mail = sponsoredEmail({
      companyName: 'Equity <Bank>',
      topicLabel: 'Banking',
      subject: 'Open a diaspora account',
      body: 'Hello <script>x</script>\n\nSecond paragraph',
      ctaUrl: 'https://equitybank.co.ke/diaspora',
      ctaLabel: 'Open an account',
      unsubscribeUrl: 'https://joinjamii.com/api/notifications/unsubscribe?u=1&t=2&k=sponsored',
    });
    expect(mail.subject).toBe('[Sponsored] Open a diaspora account');
    expect(mail.html).toContain('Sponsored · Equity &lt;Bank&gt;');
    expect(mail.html).not.toContain('<script>');
    expect(mail.html).toContain('Stop sponsored emails');
    expect(mail.text).toContain('never shares your email');
  });
});
