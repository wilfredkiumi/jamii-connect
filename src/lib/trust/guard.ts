import { NextResponse } from 'next/server';
import type { Profile } from '@/types/database';
import { getTrustStatus } from '@/lib/db/trust';
import type { TrustStatus } from './rules';
import { checkPhone } from './phone';
import { geoPolicy, isHomeCountry } from './config';

/** What a limited member is told they need to do. */
export function unlockHint(status: TrustStatus): string {
  if (status.lives_in_home_country) {
    return 'Posting is for members living in the diaspora. You can still browse and connect.';
  }
  if (!status.residence_set) return 'Add the country you live in now to your profile first.';
  if (status.phone_required && !status.phone_verified) {
    return 'Verify your mobile number first, then ask a member who knows you to vouch for you.';
  }
  if (status.needs_vouch) return 'Ask a member who knows you to vouch for you from your profile.';
  return `Ask a member who knows you to vouch for you, or connect with ${status.connections_needed} members. New accounts also unlock after 7 days.`;
}

/**
 * Returns a 403 when the member isn't trusted yet, or null to carry on.
 * `action` finishes the sentence "New members can't … yet".
 */
export async function requireTrusted(profile: Profile, action: string): Promise<NextResponse | null> {
  const status = await getTrustStatus(profile);
  if (status.trusted) return null;
  return NextResponse.json(
    { error: `New members can’t ${action} yet. ${unlockHint(status)}`, code: 'limited', trust: status },
    { status: 403 }
  );
}

/** Where new members can start topics and reply from day one: Introductions. */
export function isOpenForum(categorySlug: string, forumSlug: string): boolean {
  return categorySlug === 'general' && forumSlug === 'introductions';
}

/**
 * Forum posting. Same as requireTrusted, except that Introductions skips the
 * new-member wait. The diaspora checks still apply there: members living in a
 * home country, or flagged as needing a vouch, are refused as anywhere else.
 */
export async function requireForumAccess(
  profile: Profile,
  action: string,
  forum: { category_slug: string; forum_slug: string }
): Promise<NextResponse | null> {
  if (isOpenForum(forum.category_slug, forum.forum_slug)) {
    const status = await getTrustStatus(profile);
    const cleared = !status.needs_vouch || status.vouched;
    if (status.residence_set && !status.lives_in_home_country && cleared) return null;
  }
  return requireTrusted(profile, action);
}

/**
 * Jobs, services and events are where people sell, so they need more than
 * trust: a verified mobile from outside the home countries. That keeps the
 * marketplace for the diaspora even when someone back home gets a vouch.
 * Admins and members grandfathered by migration 013 are exempt.
 */
export async function requireDiasporaLister(profile: Profile, action: string): Promise<NextResponse | null> {
  const limited = await requireTrusted(profile, action);
  if (limited) return limited;
  if (hasListingNumber(profile)) return null;

  const phone = profile.phone_number ? checkPhone(profile.phone_number) : null;

  const error = phone?.ok
    ? `To ${action}, verify a mobile number from the country you live in now. Listings are for members living in the diaspora.`
    : `To ${action}, verify the mobile number you use in the country you live in now.`;
  return NextResponse.json({ error, code: 'diaspora_number_required' }, { status: 403 });
}

/** Exempt, or has a verified mobile from outside the home countries. Trust is checked separately. */
export function hasListingNumber(
  profile: Pick<Profile, 'is_admin' | 'trusted_at' | 'phone_number' | 'phone_verified_at'>
): boolean {
  if (profile.is_admin || profile.trusted_at) return true;
  if (!profile.phone_number || !profile.phone_verified_at) return false;
  const phone = checkPhone(profile.phone_number);
  return phone.ok && (geoPolicy() === 'off' || !isHomeCountry(phone.country));
}
