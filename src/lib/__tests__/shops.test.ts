import { describe, expect, it } from 'vitest';
import { blogPosts } from '@/lib/blog-posts';
import { SHOP_PICKS } from '@/lib/shop-picks';
import { SHOP_CITIES, citiesWithShops, getShopCity, isInCity } from '@/lib/shops';

const london = getShopCity('london')!;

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
