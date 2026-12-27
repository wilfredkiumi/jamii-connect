import { cache } from 'react';
import { listJobs } from '@/lib/db/jobs';
import { listServices, type ServiceWithProvider } from '@/lib/db/services';
import { listDirectoryShops } from '@/lib/db/shops';
import { SHOP_PICKS } from '@/lib/shop-picks';
import { SHOP_CATEGORY, withoutPicks, type DirectoryShop } from '@/lib/shops';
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
export const getShopDirectory = cache(async () => {
  const [members, all] = await Promise.all([getShops(), getDirectoryShops()]);
  const directory = withoutPicks(all, SHOP_PICKS);
  // A pick can be claimed too: link to its entry until it is.
  const claimable = new Map(
    SHOP_PICKS.flatMap((pick) => {
      const entry = all.find((s) => s.status === 'listed' && pick.location.includes(s.postcode));
      return entry ? [[pick.name, entry.slug] as const] : [];
    })
  );
  return { members, directory, claimable };
});

/** Open UK jobs whose employer says they can sponsor a work visa. */
export const getSponsoredJobs = cache(async (): Promise<Job[]> => {
  const jobs = await listJobs({ visa_sponsorship: true, country: 'United Kingdom', limit: 100 });
  return jobs.filter((j) => !j.expires_at || new Date(j.expires_at) > new Date());
});
