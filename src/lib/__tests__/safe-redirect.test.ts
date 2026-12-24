import { describe, expect, it } from 'vitest';
import { withCallback } from '../safe-redirect';

describe('withCallback', () => {
  it('carries the page they came from', () => {
    expect(withCallback('/verify-email', '/events/1?tab=a')).toBe('/verify-email?callbackUrl=%2Fevents%2F1%3Ftab%3Da');
  });

  it('leaves the link alone for the dashboard, nothing, or another site', () => {
    for (const target of ['/dashboard', null, 'https://evil.example', '//evil.example']) {
      expect(withCallback('/login', target)).toBe('/login');
    }
  });
});
