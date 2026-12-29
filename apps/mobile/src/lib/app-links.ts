const UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';

/** Website paths that go by another name in the app. */
const SCREENS: Record<string, string> = {
  '/': '/',
  '/dashboard': '/',
  '/connections': '/connections',
  '/events': '/events',
  '/jobs': '/work',
  '/services': '/work',
  '/profile': '/me',
  '/my-listings': '/listings',
  '/search': '/search',
  '/verify-phone': '/verify-phone',
};

const DETAILS: [RegExp, string][] = [
  [new RegExp(`^/events/(${UUID})$`, 'i'), '/events'],
  [new RegExp(`^/jobs/(${UUID})$`, 'i'), '/jobs'],
  [new RegExp(`^/services/(${UUID})$`, 'i'), '/services'],
  [new RegExp(`^/profile/(${UUID})$`, 'i'), '/members'],
];

/**
 * The app screen for a notification's link, or null when only the website has
 * that page. Notifications carry website paths, shared with the web inbox, so
 * they can't be handed to the router as they are.
 */
export function appRoute(url: string): string | null {
  const path = url.replace(/[?#].*$/, '').replace(/(.)\/+$/, '$1');
  if (Object.hasOwn(SCREENS, path)) return SCREENS[path];
  for (const [pattern, screen] of DETAILS) {
    const id = pattern.exec(path)?.[1];
    if (id) return `${screen}/${id}`;
  }
  return null;
}
