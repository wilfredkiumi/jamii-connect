import { query } from './index';
import type { Event, Job, Service } from '@/types/database';

export interface MyListings {
  jobs: Job[];
  events: Event[];
  services: Service[];
}

/**
 * Everything one member has listed, including closed jobs, paused services and
 * past events, so they can manage it all from one page. Newest first, except
 * events, which put upcoming ones first.
 */
export async function listMyListings(profileId: string): Promise<MyListings> {
  const [jobs, events, services] = await Promise.all([
    query<Job>('SELECT * FROM jobs WHERE posted_by = $1 ORDER BY created_at DESC LIMIT 200', [
      profileId,
    ]),
    query<Event>(
      `SELECT * FROM events WHERE created_by = $1
       ORDER BY (start_date < NOW()), CASE WHEN start_date >= NOW() THEN start_date END ASC,
                start_date DESC
       LIMIT 200`,
      [profileId]
    ),
    query<Service>(
      'SELECT * FROM services WHERE provider_id = $1 ORDER BY created_at DESC LIMIT 200',
      [profileId]
    ),
  ]);
  return { jobs, events, services };
}
