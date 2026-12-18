const PLACEHOLDER_ORIGIN = 'https://jamii.invalid';

/**
 * Returns a same-site path to send the user to after auth, or the fallback.
 *
 * Browsers treat `\` like `/`, so `/\evil.example` would leave the site.
 * Resolving against a fixed origin catches that and any other trick.
 */
export function safeCallbackUrl(raw: string | null | undefined, fallback = '/dashboard'): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return fallback;
  try {
    const url = new URL(raw, PLACEHOLDER_ORIGIN);
    if (url.origin !== PLACEHOLDER_ORIGIN) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
