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

/** Towns not listed above get a page as soon as the directory has a shop there. */
export function getShopCity(slug: string, directory: DirectoryShop[] = []): ShopCity | undefined {
  return allShopCities(directory).find((c) => c.slug === slug);
}

export type DirectoryShopStatus = 'listed' | 'claimed' | 'hidden';

/** A shop found in public place data, not listed by a member. */
export interface DirectoryShop {
  id: string;
  slug: string;
  name: string;
  street: string;
  town: string;
  /** The page it shows on, e.g. London for a shop in Enfield. */
  city: string;
  postcode: string;
  country: string;
  phone: string | null;
  website: string | null;
  is_butcher: boolean;
  status: DirectoryShopStatus;
  service_id: string | null;
}

/** One line, always naming the city so the claimed listing lands on the same page. */
export function shopAddress(shop: Pick<DirectoryShop, 'street' | 'town' | 'city' | 'postcode'>): string {
  return [shop.street, shop.town, ...(shop.city !== shop.town ? [shop.city] : []), shop.postcode].join(', ');
}

export function citySlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function allShopCities(directory: DirectoryShop[]): ShopCity[] {
  const cities = new Map(SHOP_CITIES.map((c) => [c.slug, c]));
  for (const shop of directory) {
    const base = citySlug(shop.city);
    // Birmingham in the UK and Birmingham in the US need a page each.
    const taken = cities.get(base);
    const slug = taken && taken.country !== shop.country ? `${base}-${citySlug(shop.country)}` : base;
    if (!cities.has(slug)) cities.set(slug, { slug, name: shop.city, country: shop.country });
  }
  return [...cities.values()];
}

/** Every town for the dropdowns, by name, including the ones still waiting for a first shop. */
export function townOptions<T extends Placed>(shops: T[], directory: DirectoryShop[]) {
  const counts = new Map(citiesWithShops(shops, directory).map((c) => [c.city.slug, c.count]));
  return allShopCities(directory)
    .map((city) => ({ ...city, count: counts.get(city.slug) ?? 0 }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export type ShopType = 'all' | 'butcher';

export function parseShopType(value: unknown): ShopType {
  return value === 'butcher' ? 'butcher' : 'all';
}

/** For shops described in words: does it say it has a butcher? */
export function mentionsButcher(...text: (string | null | undefined)[]): boolean {
  return /\bbutcher/i.test(text.join(' '));
}

interface Placed {
  location?: string | null;
  country?: string | null;
}

const STREET_WORDS = 'road|rd|street|st|lane|ln|avenue|ave|way|close|drive|terrace|place|row|hill';

/** True when the listing's own location names the city (not a "London Road"), in the same country. */
export function isInCity(listing: Placed, city: ShopCity): boolean {
  if (listing.country && listing.country !== city.country) return false;
  return new RegExp(`\\b${city.name}\\b(?!\\s+(?:${STREET_WORDS})\\b)`, 'i').test(listing.location ?? '');
}

/** Shops from the directory in one city that nobody has claimed yet. */
export function unclaimedIn(directory: DirectoryShop[], city: ShopCity): DirectoryShop[] {
  return directory.filter((s) => s.status === 'listed' && s.country === city.country && s.city === city.name);
}

/** Every city with a shop, counting listings and unclaimed directory shops. Biggest first. */
export function citiesWithShops<T extends Placed>(
  shops: T[],
  directory: DirectoryShop[] = []
): { city: ShopCity; count: number }[] {
  return allShopCities(directory)
    .map((city) => ({
      city,
      count: shops.filter((s) => isInCity(s, city)).length + unclaimedIn(directory, city).length,
    }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count || a.city.name.localeCompare(b.city.name));
}

/** Leaves out directory shops that are already shown as one of our picks. */
export function withoutPicks(directory: DirectoryShop[], picks: { location: string }[]): DirectoryShop[] {
  return directory.filter((s) => !picks.some((p) => p.location.includes(s.postcode)));
}

/** Whether two names at one postcode are the same shop: "CC Continental" and "C.C. Continental Supermarket Ltd". */
export function isSameShop(a: string, b: string): boolean {
  const key = (name: string) =>
    name
      .toLowerCase()
      .replace(/\b(ltd|limited|the|and|shop|store|stores|supermarket|foods?|market)\b/g, '')
      .replace(/[^a-z0-9]/g, '');
  const [x, y] = [key(a), key(b)];
  if (!x || !y) return a.trim().toLowerCase() === b.trim().toLowerCase();
  return x.startsWith(y) || y.startsWith(x);
}

/** The address of the town page a shop shows on. */
export function pageAddress(city: Pick<ShopCity, 'name' | 'country'>, directory: DirectoryShop[]): string {
  const page = allShopCities(directory).find((c) => c.name === city.name && c.country === city.country);
  return `/services/african-shops/${page?.slug ?? citySlug(city.name)}`;
}
