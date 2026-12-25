import { describe, expect, it } from 'vitest';

import { CONSENT_DAYS, parseAnswer, screenName } from '../../../apps/mobile/src/lib/analytics-consent';

const now = Date.UTC(2026, 11, 23);
const day = 24 * 60 * 60 * 1000;
const stored = (answer: string, at: number) => JSON.stringify({ answer, at });

describe('app analytics consent', () => {
  it('keeps a recent answer', () => {
    expect(parseAnswer(stored('granted', now - day), now)).toBe('granted');
    expect(parseAnswer(stored('denied', now - day), now)).toBe('denied');
  });

  it('asks again when the answer is missing, broken, expired or from the future', () => {
    expect(parseAnswer(null, now)).toBeNull();
    expect(parseAnswer('not json', now)).toBeNull();
    expect(parseAnswer('null', now)).toBeNull();
    expect(parseAnswer(stored('maybe', now), now)).toBeNull();
    expect(parseAnswer(stored('granted', now - (CONSENT_DAYS + 1) * day), now)).toBeNull();
    expect(parseAnswer(stored('granted', now + day), now)).toBeNull();
  });
});

describe('app screen names', () => {
  it('uses the route, never an ID', () => {
    expect(screenName(['members', '[id]'])).toBe('members/[id]');
    expect(screenName(['(tabs)', 'events'])).toBe('events');
    expect(screenName(['listings', 'index'])).toBe('listings');
  });

  it('names the two landing screens', () => {
    expect(screenName(['(auth)'])).toBe('welcome');
    expect(screenName(['(tabs)'])).toBe('home');
    expect(screenName([])).toBe('home');
  });
});
