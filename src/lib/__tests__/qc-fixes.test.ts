import { describe, expect, it } from 'vitest';
import { friendlyError } from '@jamii/api-client';
import { LISTING_COUNTRIES } from '@jamii/validation';
import { blogBody, blogExcerpt, blogPosts, formatBlogDate } from '@/lib/blog-posts';
import { communities } from '@/lib/communities-data';
import { resources } from '@/lib/resources-data';

describe('friendlyError', () => {
  it('never shows raw status codes', () => {
    for (const status of [400, 401, 403, 404, 413, 429, 500, 502]) {
      expect(friendlyError(status)).not.toMatch(/status|\d{3}/);
    }
    expect(friendlyError(500)).toMatch(/our side/);
  });
});

describe('blog helpers', () => {
  const post = blogPosts[0];

  it('drops the title heading from the body', () => {
    expect(blogBody(post).startsWith('#')).toBe(false);
  });

  it('builds a plain-text excerpt', () => {
    const excerpt = blogExcerpt(post);
    expect(excerpt).not.toMatch(/[#*_`]/);
    expect(excerpt.length).toBeLessThanOrEqual(151);
  });

  it('formats dates the British way', () => {
    expect(formatBlogDate('2025-06-20')).toBe('20 June 2025');
  });
});

describe('links QC found broken', () => {
  it('every community has a URL-safe slug', () => {
    for (const c of communities) expect(c.slug).toMatch(/^[a-z-]+$/);
  });

  it('resources point at official sites, not missing local files', () => {
    for (const r of resources) expect(r.link).toMatch(/^https:\/\/www\.(gov|nhs)\.uk\//);
  });
});

describe('listing countries', () => {
  it('cover the communities the home page promotes', () => {
    for (const country of ['Tanzania', 'Somalia', 'Uganda', 'Zimbabwe', 'Kenya', 'Jamaica']) {
      expect(LISTING_COUNTRIES).toContain(country);
    }
    expect(new Set(LISTING_COUNTRIES).size).toBe(LISTING_COUNTRIES.length);
  });
});
