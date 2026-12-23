/** The site's public address, without a trailing slash. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://joinjamii.com').replace(/\/$/, '');
