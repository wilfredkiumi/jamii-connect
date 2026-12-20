import { NextResponse } from 'next/server';
import type { Profile } from '@/types/database';
import { getTrustStatus } from '@/lib/db/trust';
import type { TrustStatus } from './rules';

/** What a limited member is told they need to do. */
export function unlockHint(status: TrustStatus): string {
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
