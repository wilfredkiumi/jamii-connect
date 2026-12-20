import { createHmac, timingSafeEqual } from 'node:crypto';
import { appBase } from './templates';

/**
 * One-click unsubscribe links for the digest. The token is an HMAC of the
 * member id, so the link works without signing in and can't be forged for
 * someone else. Needs EMAIL_LINK_SECRET (any long random string).
 */
function secret(): string {
  const s = process.env.EMAIL_LINK_SECRET;
  if (!s) throw new Error('EMAIL_LINK_SECRET is not set');
  return s;
}

export function unsubscribeToken(userId: string): string {
  return createHmac('sha256', secret()).update(`digest:${userId}`).digest('base64url');
}

export function verifyUnsubscribeToken(userId: string, token: string): boolean {
  const expected = Buffer.from(unsubscribeToken(userId));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function unsubscribeUrl(userId: string): string {
  return `${appBase()}/api/notifications/unsubscribe?u=${userId}&t=${unsubscribeToken(userId)}`;
}
