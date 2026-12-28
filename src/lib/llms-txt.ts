import { blogExcerpt, blogPosts } from '@/lib/blog-posts';
import { communities } from '@/lib/communities-data';
import type { DirectoryPages } from '@/lib/directory';
import { forumCategories } from '@/lib/forums-data';
import { SITE_URL } from '@/lib/site-url';

const link = (name: string, path: string, note?: string) =>
  `- [${name}](${SITE_URL}${path})${note ? `: ${note}` : ''}`;

/** A guide to the public pages for AI assistants, in the llmstxt.org format. */
export function buildLlmsTxt(directory: DirectoryPages | null): string {
  const sections: [string, string[]][] = [
    [
      'Main pages',
      [
        link('About', '/about', 'what Join Jamii is, who it is for and what "Jamii" means'),
        link('Jobs', '/jobs', 'open jobs posted by members and employers'),
        ...(directory?.sponsoredJobs
          ? [link('UK visa sponsorship jobs', '/jobs/visa-sponsorship', 'jobs whose employer says they can sponsor, and how to check an offer')]
          : []),
        link('Events', '/events', 'upcoming cultural, networking and social events'),
        link('Services', '/services', 'professional services offered by members'),
        link('Forums', '/forums', 'community discussions'),
        link('Settling in', '/resources', 'links to official guides on moving and settling'),
        link('Contact', '/contact', 'hello@joinjamii.com'),
      ],
    ],
    ['Guides', blogPosts.map((p) => link(p.title, `/blog/${p.slug}`, p.description ?? blogExcerpt(p)))],
    [
      'African and Caribbean shops',
      directory?.shops
        ? [
            link('All towns', '/services/african-shops', 'food shops and butchers by town. Most come from public place data and have not been checked by us'),
            ...directory.cities.map(({ city, count }) =>
              link(`${city.name}, ${city.country}`, `/services/african-shops/${city.slug}`, `${count} shops`)
            ),
          ]
        : [],
    ],
    [
      'Communities',
      [
        link('All communities', '/communities'),
        ...communities.map((c) => link(`${c.name} diaspora`, `/communities/${c.slug}`, c.blurb)),
      ],
    ],
    [
      'Forums',
      forumCategories.flatMap((c) => c.forums.map((f) => link(f.name, `/forums/${c.slug}/${f.slug}`, f.description))),
    ],
    ['Optional', [link('Sitemap', '/sitemap.xml'), link('Privacy', '/privacy'), link('Terms', '/terms')]],
  ];

  return [
    '# Join Jamii',
    '> Join Jamii connects African and Caribbean families across the diaspora, with jobs, events, services, forums, guides and a directory of African and Caribbean shops.',
    '"Jamii" is Swahili for family and community. Public pages can be read without an account. Connecting with members and posting need one.',
    ...sections.filter(([, links]) => links.length > 0).map(([title, links]) => `## ${title}\n\n${links.join('\n')}`),
  ].join('\n\n') + '\n';
}
