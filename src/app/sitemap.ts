import type { MetadataRoute } from 'next';
import { blogPosts } from '@/lib/blog-posts';
import { communities } from '@/lib/communities-data';
import { forumCategories } from '@/lib/forums-data';
import { directoryPaths, getDirectoryPages } from '@/lib/directory';
import { listSitemapRows, type SitemapRow } from '@/lib/db/sitemap';
import { SITE_URL } from '@/lib/site-url';

// Listings change daily, so build the sitemap on request.
export const dynamic = 'force-dynamic';

const PAGES = [
  '/', '/about', '/jobs', '/events', '/services', '/forums', '/communities',
  '/blog', '/resources', '/contact', '/signup', '/privacy', '/terms',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let listings: SitemapRow[] = [];
  let directories: string[] = [];
  try {
    [listings, directories] = await Promise.all([listSitemapRows(), getDirectoryPages().then(directoryPaths)]);
  } catch (error) {
    // The fixed pages are still worth serving if the database is unreachable.
    console.error('Sitemap: could not load listings', error);
  }

  return [
    ...PAGES.map((path) => ({ url: `${SITE_URL}${path === '/' ? '' : path}` })),
    ...directories.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...communities.map((c) => ({ url: `${SITE_URL}/communities/${c.slug}` })),
    ...blogPosts.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: p.date })),
    ...forumCategories.flatMap((c) =>
      c.forums.map((f) => ({ url: `${SITE_URL}/forums/${c.slug}/${f.slug}` })),
    ),
    ...listings.map((row) => ({ url: `${SITE_URL}${row.path}`, lastModified: row.updated_at })),
  ];
}
