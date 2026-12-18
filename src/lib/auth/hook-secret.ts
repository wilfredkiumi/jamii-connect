import { timingSafeEqual } from 'node:crypto';

/**
 * Checks the shared secret sent by the Cognito Post Confirmation Lambda.
 * Fails closed when COGNITO_HOOK_SECRET is unset, so the hook is off until
 * the secret exists in both Vercel and the Lambda.
 */
export function isValidHookSecret(provided: string | null | undefined): boolean {
  const expected = process.env.COGNITO_HOOK_SECRET;
  if (!expected || expected.length < 32 || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
