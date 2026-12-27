import { cache } from 'react';
import { listJobs } from '@/lib/db/jobs';
import { listServices, type ServiceWithProvider } from '@/lib/db/services';
import { SHOP_CATEGORY } from '@/lib/shops';
import type { Job } from '@/types/database';

// Cached per request, because the page and its metadata both need the list.

/** Every live shop, featured first. */
export const getShops = cache(
  (): Promise<ServiceWithProvider[]> => listServices({ category: SHOP_CATEGORY, limit: 500 })
);

/** Open UK jobs whose employer says they can sponsor a work visa. */
export const getSponsoredJobs = cache(async (): Promise<Job[]> => {
  const jobs = await listJobs({ visa_sponsorship: true, country: 'United Kingdom', limit: 100 });
  return jobs.filter((j) => !j.expires_at || new Date(j.expires_at) > new Date());
});
