import { cache } from 'react';
import { listJobs } from '@/lib/db/jobs';
import { listServices, type ServiceWithProvider } from '@/lib/db/services';
import { listDirectoryShops } from '@/lib/db/shops';
import { SHOP_PICKS } from '@/lib/shop-picks';
import {
  MIN_LISTINGS_FOR_SEARCH,
  SHOP_CATEGORY,
  citiesWithShops,
  withoutPicks,
  type DirectoryShop,
  type ShopCity,
} from '@/lib/shops';
import type { Job } from '@/types/database';

// Cached per request, because the page and its metadata both need the list.

/** Every live shop, featured first. */
export const getShops = cache(
  (): Promise<ServiceWithProvider[]> => listServices({ category: SHOP_CATEGORY, limit: 500 })
);

/**
 * Shops found in public place data, claimed ones included so their town keeps
 * its page. The rest of the page still works if they can't be read.
 */
export const getDirectoryShops = cache(async (): Promise<DirectoryShop[]> => {
  try {
    return await listDirectoryShops();
  } catch (error) {
    console.error('Shop directory: could not load shops', error);
    return [];
  }
});

/** Everything the shop pages count and show, with nothing listed twice. */
async function loadShopDirectory(strict: boolean) {
  const [members, all] = await Promise.all([getShops(), strict ? listDirectoryShops() : getDirectoryShops()]);
  const directory = withoutPicks(all, SHOP_PICKS);
  // A pick can be claimed too: link to its entry until it is.
  const claimable = new Map(
    SHOP_PICKS.flatMap((pick) => {
      const entry = all.find((s) => s.status === 'listed' && pick.location.includes(s.postcode));
      return entry ? [[pick.name, entry.slug] as const] : [];
    })
  );
  return { members, directory, claimable };
}

const loadOnce = cache(loadShopDirectory);

/** `strict` fails when the directory can't be read, for pages that are saved and served again. */
export function getShopDirectory({ strict = false } = {}) {
  return loadOnce(strict);
}

/** Open UK jobs whose employer says they can sponsor a work visa. */
export const getSponsoredJobs = cache(async (): Promise<Job[]> => {
  const jobs = await listJobs({ visa_sponsorship: true, country: 'United Kingdom', limit: 100 });
  return jobs.filter((j) => !j.expires_at || new Date(j.expires_at) > new Date());
});

export interface DirectoryPages {
  shops: boolean;
  cities: { city: ShopCity; count: number }[];
  sponsoredJobs: boolean;
}

/** The directory pages that have enough listings to be worth finding. */
export async function getDirectoryPages(): Promise<DirectoryPages> {
  const [{ members, directory }, jobs] = await Promise.all([getShopDirectory(), getSponsoredJobs()]);
  const total = SHOP_PICKS.length + members.length + directory.filter((s) => s.status === 'listed').length;
  return {
    shops: total >= MIN_LISTINGS_FOR_SEARCH,
    cities: citiesWithShops([...SHOP_PICKS, ...members], directory).filter((c) => c.count >= MIN_LISTINGS_FOR_SEARCH),
    sponsoredJobs: jobs.length >= MIN_LISTINGS_FOR_SEARCH,
  };
}

export function directoryPaths(pages: DirectoryPages): string[] {
  return [
    ...(pages.shops ? ['/services/african-shops'] : []),
    ...pages.cities.map((c) => `/services/african-shops/${c.city.slug}`),
    ...(pages.sponsoredJobs ? ['/jobs/visa-sponsorship'] : []),
  ];
}
