import { describe, expect, it } from 'vitest';
import { buildLlmsTxt } from '../llms-txt';
import { blogPosts } from '../blog-posts';
import { eventDate, isJobOpen, shorten } from '../listing-facts';
import type { Job } from '@/types/database';

describe('llms.txt', () => {
  it('lists every guide and the towns with enough shops', () => {
    const text = buildLlmsTxt({
      shops: true,
      cities: [{ city: { slug: 'leeds', name: 'Leeds', country: 'United Kingdom' }, count: 12 }],
      sponsoredJobs: false,
    });
    expect(text.startsWith('# Join Jamii\n\n> ')).toBe(true);
    for (const post of blogPosts) expect(text).toContain(`/blog/${post.slug})`);
    expect(text).toContain('/services/african-shops/leeds): 12 shops');
    expect(text).not.toContain('/jobs/visa-sponsorship');
  });

  it('still lists the fixed pages without the database', () => {
    const text = buildLlmsTxt(null);
    expect(text).toContain('/communities/kenyan)');
    expect(text).not.toContain('african-shops');
  });
});

describe('server-rendered listings', () => {
  it('names the time zone on event dates', () => {
    expect(eventDate('2027-07-01T18:00:00Z')).toMatch(/1 July 2027.*19:00 BST/);
  });

  it('treats paused and expired jobs as closed', () => {
    const job = { is_active: true, expires_at: null } as Job;
    expect(isJobOpen(job)).toBe(true);
    expect(isJobOpen({ ...job, is_active: false })).toBe(false);
    expect(isJobOpen({ ...job, expires_at: '2020-01-01' })).toBe(false);
  });

  it('cuts long text at a word', () => {
    expect(shorten('one two three', 9)).toBe('one two…');
  });
});
