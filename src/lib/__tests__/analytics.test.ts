import { describe, expect, it } from 'vitest';
import { CONSENT_DAYS, isTrackedPath, parseConsent, reportableUrl } from '../analytics';

const site = 'https://joinjamii.com';

describe('reportableUrl', () => {
  it('drops emails, searches and invite codes from the query', () => {
    expect(reportableUrl(`${site}/login?email=a%40b.com&callbackUrl=/jobs`)).toBe(`${site}/login`);
    expect(reportableUrl(`${site}/search?q=Jane+Doe`)).toBe(`${site}/search`);
    expect(reportableUrl(`${site}/signup?ref=ABC123`)).toBe(`${site}/signup`);
  });

  it('masks member profiles and invite links', () => {
    expect(reportableUrl(`${site}/profile/1234`)).toBe(`${site}/profile/member`);
    expect(reportableUrl(`${site}/profile`)).toBe(`${site}/profile`);
    expect(reportableUrl(`${site}/invite/ABC123`)).toBe(`${site}/invite/code`);
  });

  it('keeps campaign tags unless they hold an email', () => {
    expect(reportableUrl(`${site}/?utm_source=linkedin&x=1`)).toBe(`${site}/?utm_source=linkedin`);
    expect(reportableUrl(`${site}/?utm_content=a%40b.com`)).toBe(`${site}/`);
  });
});

describe('parseConsent', () => {
  const now = Date.UTC(2027, 0, 1);
  const daysAgo = (n: number) => now - n * 86_400_000;

  it('reads a recent answer and forgets an old one', () => {
    expect(parseConsent(`granted:${daysAgo(1)}`, now)).toBe('granted');
    expect(parseConsent(`denied:${daysAgo(CONSENT_DAYS - 1)}`, now)).toBe('denied');
    expect(parseConsent(`granted:${daysAgo(CONSENT_DAYS)}`, now)).toBeNull();
  });

  it('treats missing or malformed values as unanswered', () => {
    for (const raw of [null, '', 'granted', 'yes:1', 'granted:abc']) expect(parseConsent(raw, now)).toBeNull();
  });
});

describe('isTrackedPath', () => {
  it('leaves out staff pages only', () => {
    expect(isTrackedPath('/admin')).toBe(false);
    expect(isTrackedPath('/admin/reports')).toBe(false);
    expect(isTrackedPath('/jobs')).toBe(true);
  });
});
