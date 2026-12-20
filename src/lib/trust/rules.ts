import { getCountryCode } from '@jamii/validation';
import { geoPolicy, isHomeCountry, phoneRequired, TRUST_MIN_CONNECTIONS, TRUST_MIN_DAYS } from './config';

export interface TrustInputs {
  is_admin: boolean;
  trusted_at?: string | null;
  vouched_at?: string | null;
  phone_verified_at?: string | null;
  needs_vouch?: boolean;
  created_at: string;
  /** "Country you live in" from the profile (a name, e.g. "United Kingdom"). */
  country?: string | null;
  /** Accepted connections with members who joined over TRUST_MIN_DAYS ago. */
  established_connections: number;
}

export interface TrustStatus {
  trusted: boolean;
  phone_required: boolean;
  phone_verified: boolean;
  vouched: boolean;
  needs_vouch: boolean;
  /** They've said which country they live in. */
  residence_set: boolean;
  /** They live in a home country, so they can browse and connect but never post. */
  lives_in_home_country: boolean;
  connections: number;
  connections_needed: number;
  /** When the 7-day rule unlocks the account (null if it doesn't apply). */
  unlocks_at: string | null;
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * Trusted when an admin says so (or they were grandfathered), or when they
 * live in the diaspora (country set, not a home country), have a verified
 * phone (when required), and one of: a vouch from a member, or, for
 * members not flagged for vouching, 3 established connections or 7 days.
 */
export function evaluateTrust(p: TrustInputs, now = Date.now()): TrustStatus {
  const required = phoneRequired();
  const phoneOk = !required || Boolean(p.phone_verified_at);
  const vouched = Boolean(p.vouched_at);
  const unlockTime = new Date(p.created_at).getTime() + TRUST_MIN_DAYS * DAY;
  const flagged = Boolean(p.needs_vouch);
  const organic = !flagged && (p.established_connections >= TRUST_MIN_CONNECTIONS || now >= unlockTime);

  // Posting is for members living in the diaspora: "where you live now" must
  // be set, and not be a home country (unless the country check is off).
  const residence = getCountryCode(p.country);
  const residenceSet = Boolean(p.country?.trim());
  const livesHome = geoPolicy() !== 'off' && isHomeCountry(residence);
  const residenceOk = residenceSet && !livesHome;

  const trusted = p.is_admin || Boolean(p.trusted_at) || (residenceOk && phoneOk && (vouched || organic));

  return {
    trusted,
    phone_required: required,
    phone_verified: Boolean(p.phone_verified_at),
    vouched,
    needs_vouch: flagged,
    residence_set: residenceSet,
    lives_in_home_country: livesHome,
    connections: p.established_connections,
    connections_needed: TRUST_MIN_CONNECTIONS,
    unlocks_at: flagged ? null : new Date(unlockTime).toISOString(),
  };
}
