import { queryOne } from './index';

export interface DashboardStats {
  totalMembers: number;
  countries: number;
  activeJobs: number;
  upcomingEvents: number;
  connections: number;
}

/** Real headline counts for the dashboard. `profileId` scopes the connection count. */
export async function getDashboardStats(profileId: string | null): Promise<DashboardStats> {
  const row = await queryOne<{
    total_members: string;
    countries: string;
    active_jobs: string;
    upcoming_events: string;
    connections: string;
  }>(
    `SELECT
       (SELECT COUNT(*) FROM profiles) AS total_members,
       -- Countries members live in and come from.
       (SELECT COUNT(DISTINCT LOWER(TRIM(c))) FROM (
          SELECT country AS c FROM profiles
          UNION ALL
          SELECT unnest(heritage_countries) FROM profiles
        ) all_countries WHERE c IS NOT NULL AND TRIM(c) <> '') AS countries,
       (SELECT COUNT(*) FROM jobs WHERE is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW())) AS active_jobs,
       (SELECT COUNT(*) FROM events WHERE start_date >= NOW()) AS upcoming_events,
       (SELECT COUNT(*) FROM connections
          WHERE status = 'accepted' AND $1::uuid IS NOT NULL
            AND (requester_id = $1::uuid OR addressee_id = $1::uuid)) AS connections`,
    [profileId]
  );
  return {
    totalMembers: Number(row?.total_members ?? 0),
    countries: Number(row?.countries ?? 0),
    activeJobs: Number(row?.active_jobs ?? 0),
    upcomingEvents: Number(row?.upcoming_events ?? 0),
    connections: Number(row?.connections ?? 0),
  };
}
