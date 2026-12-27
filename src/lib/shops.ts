/** Service category that puts a listing in the African shops directory. */
export const SHOP_CATEGORY = 'Shops & Groceries';

/**
 * A directory page with only a couple of entries is no use to someone arriving
 * from Google, so pages stay out of search until they reach this many.
 */
export const MIN_LISTINGS_FOR_SEARCH = 3;

export interface ShopCity {
  slug: string;
  name: string;
  country: string;
}

export const SHOP_CITIES: ShopCity[] = [
  { slug: 'london', name: 'London', country: 'United Kingdom' },
  { slug: 'birmingham', name: 'Birmingham', country: 'United Kingdom' },
  { slug: 'walsall', name: 'Walsall', country: 'United Kingdom' },
  { slug: 'wolverhampton', name: 'Wolverhampton', country: 'United Kingdom' },
  { slug: 'manchester', name: 'Manchester', country: 'United Kingdom' },
  { slug: 'leeds', name: 'Leeds', country: 'United Kingdom' },
  { slug: 'leicester', name: 'Leicester', country: 'United Kingdom' },
  { slug: 'rotherham', name: 'Rotherham', country: 'United Kingdom' },
  { slug: 'nottingham', name: 'Nottingham', country: 'United Kingdom' },
  { slug: 'bristol', name: 'Bristol', country: 'United Kingdom' },
  { slug: 'glasgow', name: 'Glasgow', country: 'United Kingdom' },
  { slug: 'cardiff', name: 'Cardiff', country: 'United Kingdom' },
  { slug: 'houston', name: 'Houston', country: 'United States' },
  { slug: 'atlanta', name: 'Atlanta', country: 'United States' },
  { slug: 'new-york', name: 'New York', country: 'United States' },
  { slug: 'toronto', name: 'Toronto', country: 'Canada' },
];

export function getShopCity(slug: string): ShopCity | undefined {
  return SHOP_CITIES.find((c) => c.slug === slug);
}

interface Placed {
  location?: string | null;
  country?: string | null;
}

/** True when the listing's own location names the city, in the same country. */
export function isInCity(listing: Placed, city: ShopCity): boolean {
  if (listing.country && listing.country !== city.country) return false;
  return new RegExp(`\\b${city.name}\\b`, 'i').test(listing.location ?? '');
}

export function citiesWithShops<T extends Placed>(shops: T[]): { city: ShopCity; count: number }[] {
  return SHOP_CITIES.map((city) => ({ city, count: shops.filter((s) => isInCity(s, city)).length })).filter(
    (c) => c.count > 0
  );
}
