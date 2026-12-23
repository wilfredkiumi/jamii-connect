import { query } from './index';

export interface SitemapRow {
  path: string;
  updated_at: Date;
}

/**
 * Public listings and forum topics for the sitemap: open jobs, upcoming events
 * and active services. Member profiles and posts are deliberately left out.
 */
export async function listSitemapRows(): Promise<SitemapRow[]> {
  return query<SitemapRow>(
    `(SELECT '/jobs/' || id AS path, updated_at FROM jobs
       WHERE is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW())
       ORDER BY updated_at DESC LIMIT 10000)
     UNION ALL
     (SELECT '/events/' || id, updated_at FROM events
       WHERE start_date >= NOW() ORDER BY updated_at DESC LIMIT 10000)
     UNION ALL
     (SELECT '/services/' || id, updated_at FROM services
       WHERE is_active = TRUE ORDER BY updated_at DESC LIMIT 10000)
     UNION ALL
     (SELECT '/forums/' || category_slug || '/' || forum_slug || '/' || slug, updated_at FROM forum_topics
       ORDER BY updated_at DESC LIMIT 10000)`
  );
}
