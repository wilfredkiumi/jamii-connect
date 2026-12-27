import { describe, expect, it } from 'vitest';
import { shopSuggestionSchema } from '@jamii/validation';
import { blogPosts } from '@/lib/blog-posts';
import { SHOP_PICKS } from '@/lib/shop-picks';
import {
  SHOP_CITIES,
  citiesWithShops,
  getShopCity,
  isInCity,
  isSameShop,
  mentionsButcher,
  shopAddress,
  townOptions,
  unclaimedIn,
  withoutPicks,
  type DirectoryShop,
} from '@/lib/shops';

const london = getShopCity('london')!;

const shop = (over: Partial<DirectoryShop>): DirectoryShop => ({
  id: 'id',
  slug: 'a-shop-luton',
  name: 'A shop',
  street: '1 London Road',
  town: 'Luton',
  city: 'Luton',
  postcode: 'LU1 1AA',
  country: 'United Kingdom',
  phone: null,
  website: null,
  is_butcher: false,
  status: 'listed',
  service_id: null,
  ...over,
});

describe('shop directory', () => {
  it('matches a city named anywhere in the location', () => {
    expect(isInCity({ location: 'Peckham, london SE15', country: 'United Kingdom' }, london)).toBe(true);
  });

  it('ignores the same name in another country, part-words and missing locations', () => {
    expect(isInCity({ location: 'London, Ontario', country: 'Canada' }, london)).toBe(false);
    expect(isInCity({ location: 'Londonderry', country: 'United Kingdom' }, london)).toBe(false);
    expect(isInCity({ location: null, country: 'United Kingdom' }, london)).toBe(false);
  });

  it('lists only cities that have shops', () => {
    const found = citiesWithShops([
      { location: 'Handsworth, Birmingham', country: 'United Kingdom' },
      { location: 'Birmingham', country: null },
      { location: 'Luton', country: 'United Kingdom' },
    ]);
    expect(found.map((c) => [c.city.slug, c.count])).toEqual([['birmingham', 2]]);
  });

  it('gives a town its own page once the directory has a shop there', () => {
    const directory = [shop({}), shop({ town: 'Enfield', city: 'London' })];
    expect(getShopCity('luton')).toBeUndefined();
    expect(getShopCity('luton', directory)?.name).toBe('Luton');
    expect(citiesWithShops([], directory).map((c) => c.city.slug)).toEqual(['london', 'luton']);
  });

  it('keeps the page but drops the entry when a shop is claimed', () => {
    const directory = [shop({ status: 'claimed' })];
    const luton = getShopCity('luton', directory)!;
    expect(unclaimedIn(directory, luton)).toEqual([]);
  });

  it('puts a claimed listing on the same city page and no other', () => {
    const claimed = { location: shopAddress(shop({ town: 'Enfield', city: 'London' })), country: 'United Kingdom' };
    expect(isInCity(claimed, london)).toBe(true);
    expect(isInCity({ ...claimed, location: shopAddress(shop({})) }, london)).toBe(false);
  });

  it('keeps towns with the same name in different countries apart', () => {
    const directory = [shop({}), shop({ city: 'Birmingham', country: 'United States' })];
    const us = getShopCity('birmingham-united-states', directory)!;
    expect(us.country).toBe('United States');
    expect(unclaimedIn(directory, us)).toHaveLength(1);
    expect(unclaimedIn(directory, getShopCity('birmingham', directory)!)).toHaveLength(0);
  });

  it('offers every town by name, with and without shops', () => {
    const towns = townOptions([], [shop({})]);
    expect(towns.find((t) => t.slug === 'luton')?.count).toBe(1);
    expect(towns.find((t) => t.slug === 'houston')?.count).toBe(0);
    expect(towns.map((t) => t.name)).toEqual(towns.map((t) => t.name).sort((a, b) => a.localeCompare(b)));
  });

  it('knows a butcher from its description', () => {
    expect(mentionsButcher('A farm shop and butchery')).toBe(true);
    expect(mentionsButcher('Yams and plantain', null)).toBe(false);
  });

  it('spots a suggestion for a shop already listed', () => {
    expect(isSameShop('CC Continental Supermarket, Chapeltown', 'C.C. Continental Supermarket Ltd')).toBe(true);
    expect(isSameShop('Muna Afro-Caribbean Market', 'Apollo Supermarket')).toBe(false);
    expect(isSameShop('The Food Store', 'The Market')).toBe(false);
  });

  it('tidies a suggestion and refuses a bad link', () => {
    const base = { name: 'Muna', street: '1 High Street', town: 'Walsall', postcode: 'ws1  1sz', country: 'United Kingdom' };
    const ok = shopSuggestionSchema.parse({ ...base, website: 'muna.co.uk', phone: '' });
    expect(ok).toMatchObject({ postcode: 'WS1 1SZ', website: 'https://muna.co.uk', phone: undefined, is_butcher: false });
    expect(shopSuggestionSchema.safeParse({ ...base, website: 'javascript:alert(1)' }).success).toBe(false);
  });

  it('does not repeat a shop we recommend', () => {
    expect(withoutPicks([shop({})], [{ location: '1 London Road, Luton LU1 1AA' }])).toEqual([]);
  });

  it('shows every shop we recommend on a city page', () => {
    for (const pick of SHOP_PICKS) expect(SHOP_CITIES.some((city) => isInCity(pick, city))).toBe(true);
  });
});

describe('blog posts', () => {
  it('have unique addresses and descriptions that fit a search result', () => {
    expect(new Set(blogPosts.map((p) => p.slug)).size).toBe(blogPosts.length);
    for (const post of blogPosts) expect((post.description ?? '').length).toBeLessThanOrEqual(160);
  });
});
