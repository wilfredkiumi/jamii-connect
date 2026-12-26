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

/** What the link turns off: the digest, sponsored emails from businesses, or Join Jamii news. */
export type UnsubscribeKind = 'digest' | 'sponsored' | 'news';

export function unsubscribeToken(userId: string, kind: UnsubscribeKind = 'digest'): string {
  return createHmac('sha256', secret()).update(`${kind}:${userId}`).digest('base64url');
}

export function verifyUnsubscribeToken(userId: string, token: string, kind: UnsubscribeKind = 'digest'): boolean {
  const expected = Buffer.from(unsubscribeToken(userId, kind));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function unsubscribeUrl(userId: string, kind: UnsubscribeKind = 'digest'): string {
  const k = kind === 'digest' ? '' : `&k=${kind}`;
  return `${appBase()}/api/notifications/unsubscribe?u=${userId}&t=${unsubscribeToken(userId, kind)}${k}`;
}
