/**
 * Google Analytics 4, only with consent.
 *
 * Nothing from Google loads until the visitor accepts, and nothing at all
 * happens while NEXT_PUBLIC_GA_ID is blank (previews, staging, local dev).
 */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID?.trim() ?? '';

export type AnalyticsConsent = 'granted' | 'denied';

const CONSENT_KEY = 'jamii-analytics-consent';
const CONSENT_EVENT = 'jamii-analytics-consent-change';
/** Ask again after six months, whichever way they answered. */
export const CONSENT_DAYS = 180;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The stored answer, or null if there is none or it has lapsed. */
export function parseConsent(raw: string | null, now: number): AnalyticsConsent | null {
  if (!raw) return null;
  const [choice, at] = raw.split(':');
  if (choice !== 'granted' && choice !== 'denied') return null;
  const age = now - Number(at);
  return age >= 0 && age < CONSENT_DAYS * DAY_MS ? choice : null;
}

// Used when storage is blocked, so the answer still holds for this visit.
let sessionAnswer: AnalyticsConsent | null = null;

export function readConsent(): AnalyticsConsent | null {
  try {
    return parseConsent(localStorage.getItem(CONSENT_KEY), Date.now()) ?? sessionAnswer;
  } catch {
    return sessionAnswer;
  }
}

/** Saves the answer, or clears it (null) so the banner asks again. */
export function saveConsent(choice: AnalyticsConsent | null) {
  sessionAnswer = choice;
  try {
    if (choice) localStorage.setItem(CONSENT_KEY, `${choice}:${Date.now()}`);
    else localStorage.removeItem(CONSENT_KEY);
  } catch {
    // Storage blocked: sessionAnswer covers this visit.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function subscribeToConsent(onChange: () => void) {
  window.addEventListener(CONSENT_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CONSENT_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** Removes the cookies Google Analytics set, on this host and its parent domain. */
export function clearAnalyticsCookies() {
  const domains = ['', `; domain=${location.hostname}`, `; domain=.${location.hostname}`];
  for (const cookie of document.cookie.split('; ')) {
    const name = cookie.split('=')[0];
    if (name !== '_ga' && !name.startsWith('_ga_')) continue;
    for (const domain of domains) document.cookie = `${name}=; path=/; max-age=0${domain}`;
  }
}

const CAMPAIGN_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id', 'gclid'];

/**
 * The address as reported to Google. Sign-in links carry email addresses,
 * searches carry names, and profile and invite paths identify a member, so
 * only the page and campaign tags are kept.
 */
export function reportableUrl(href: string): string {
  const url = new URL(href);
  const path = url.pathname
    .replace(/^\/profile\/[^/]+/, '/profile/member')
    .replace(/^\/invite\/[^/]+/, '/invite/code');
  const kept = new URLSearchParams();
  for (const key of CAMPAIGN_PARAMS) {
    const value = url.searchParams.get(key);
    if (value && !value.includes('@')) kept.set(key, value);
  }
  const query = kept.toString();
  return `${url.origin}${path}${query ? `?${query}` : ''}`;
}

/** Staff pages are left out of the figures. */
export function isTrackedPath(pathname: string): boolean {
  return pathname !== '/admin' && !pathname.startsWith('/admin/');
}
