import { afterEach, describe, expect, it } from 'vitest';
import { isValidHookSecret } from '../hook-secret';

const SECRET = 'a'.repeat(64);

describe('isValidHookSecret', () => {
  afterEach(() => {
    delete process.env.COGNITO_HOOK_SECRET;
  });

  it('rejects everything when the secret is unset or too short', () => {
    expect(isValidHookSecret(SECRET)).toBe(false);
    process.env.COGNITO_HOOK_SECRET = 'short';
    expect(isValidHookSecret('short')).toBe(false);
  });

  it('accepts only the exact secret', () => {
    process.env.COGNITO_HOOK_SECRET = SECRET;
    expect(isValidHookSecret(SECRET)).toBe(true);
    expect(isValidHookSecret(SECRET.slice(1))).toBe(false);
    expect(isValidHookSecret('b'.repeat(64))).toBe(false);
    expect(isValidHookSecret(null)).toBe(false);
  });
});
