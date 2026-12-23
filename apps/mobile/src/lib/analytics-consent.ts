export type Answer = 'granted' | 'denied';

/** Ask again after this long, the same as the website. */
export const CONSENT_DAYS = 180;

const DAY = 24 * 60 * 60 * 1000;

/** The stored answer, or null when there is none, it's unreadable, or it's too old. */
export function parseAnswer(stored: string | null, now: number): Answer | null {
  if (!stored) return null;
  try {
    const { answer, at } = JSON.parse(stored) as { answer?: unknown; at?: unknown };
    if (answer !== 'granted' && answer !== 'denied') return null;
    if (typeof at !== 'number' || at > now || now - at > CONSENT_DAYS * DAY) return null;
    return answer;
  } catch {
    return null;
  }
}

/** Names a screen by its route, e.g. "members/[id]", so no member or listing is identified. */
export function screenName(segments: readonly string[]): string {
  const path = segments.filter((part) => !part.startsWith('(') && part !== 'index').join('/');
  if (path) return path;
  return segments[0] === '(auth)' ? 'welcome' : 'home';
}
