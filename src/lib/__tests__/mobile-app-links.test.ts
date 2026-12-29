import { describe, expect, it } from 'vitest';
import { appRoute } from '../../../apps/mobile/src/lib/app-links';

const ID = '3f2b8c1e-5d7a-4e6b-9c0d-1a2b3c4d5e6f';

describe('appRoute', () => {
  it.each([
    [`/events/${ID}`, `/events/${ID}`],
    [`/services/${ID}`, `/services/${ID}`],
    [`/jobs/${ID}`, `/jobs/${ID}`],
    [`/profile/${ID}`, `/members/${ID}`],
    ['/connections', '/connections'],
    ['/dashboard', '/'],
    ['/my-listings/', '/listings'],
    ['/jobs?type=visa', '/work'],
  ])('opens %s in the app', (url, route) => {
    expect(appRoute(url)).toBe(route);
  });

  it.each([
    `/posts/${ID}`,
    '/forums/country/kenya/hello',
    '/business',
    '/admin/shops',
    '/services/african-shops/suggest',
    '/services/african-shops/claim/mama-shop',
    '/events/create',
    '/_sitemap',
    '/constructor',
  ])('leaves %s to the website', (url) => {
    expect(appRoute(url)).toBeNull();
  });
});
