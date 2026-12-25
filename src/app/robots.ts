import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site-url';

export default function robots(): MetadataRoute.Robots {
  // Staging and preview deployments stay out of search results.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/', '/admin', '/dashboard', '/my-listings', '/notifications',
        '/verify-phone', '/verify-email', '/forgot-password', '/invite/', '/invite-friends', '/search', '/unsubscribed',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
