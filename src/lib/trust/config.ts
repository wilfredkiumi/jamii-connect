/**
 * Settings for the anti-spam trust rules. All env-driven so they can be
 * switched on per environment (staging first) without a deploy.
 */

/** ISO codes for Africa and the Caribbean: the "home" countries for Join Jamii. */
export const DEFAULT_HOME_COUNTRIES = [
  // Africa
  'DZ', 'AO', 'BJ', 'BW', 'BF', 'BI', 'CV', 'CM', 'CF', 'TD', 'KM', 'CG', 'CD', 'CI', 'DJ', 'EG', 'GQ', 'ER',
  'SZ', 'ET', 'GA', 'GM', 'GH', 'GN', 'GW', 'KE', 'LS', 'LR', 'LY', 'MG', 'MW', 'ML', 'MR', 'MU', 'MA', 'MZ',
  'NA', 'NE', 'NG', 'RW', 'ST', 'SN', 'SC', 'SL', 'SO', 'ZA', 'SS', 'SD', 'TZ', 'TG', 'TN', 'UG', 'ZM', 'ZW',
  // Caribbean (including CARICOM's mainland members)
  'AG', 'AI', 'AW', 'BB', 'BQ', 'BS', 'BZ', 'CU', 'CW', 'DM', 'DO', 'GD', 'GY', 'HT', 'JM', 'KN', 'KY', 'LC',
  'MS', 'SR', 'SX', 'TC', 'TT', 'VC', 'VG', 'VI',
];

/**
 * What to do when someone signs up from a home-country IP or phone number:
 * - flag (default): let them in, but they need a vouch from a member
 * - block: refuse sign-up (VPNs get round the IP check; the phone check holds)
 * - off: no country check
 */
export type GeoPolicy = 'flag' | 'block' | 'off';

export function geoPolicy(): GeoPolicy {
  const v = process.env.GEO_POLICY?.trim().toLowerCase();
  return v === 'block' || v === 'off' ? v : 'flag';
}

export function homeCountries(): Set<string> {
  const raw = process.env.HOME_COUNTRIES?.trim();
  const list = raw ? raw.split(/[\s,]+/) : DEFAULT_HOME_COUNTRIES;
  return new Set(list.map((c) => c.toUpperCase()).filter(Boolean));
}

export function isHomeCountry(code: string | null | undefined): boolean {
  return Boolean(code) && homeCountries().has(code!.toUpperCase());
}

/** New members must verify a mobile number before they can be trusted. */
export function phoneRequired(): boolean {
  return process.env.PHONE_VERIFICATION_ENABLED === 'true';
}

export const TRUST_MIN_CONNECTIONS = 3;
export const TRUST_MIN_DAYS = 7;
/** Vouches (manual and via invites) a member can give in 7 days. Admins have no limit. */
export const VOUCHES_PER_WEEK = 10;
/** Connection requests a limited member can send in 24 hours. */
export const LIMITED_REQUESTS_PER_DAY = 10;
/** Connection requests anyone can send in 24 hours. */
export const REQUESTS_PER_DAY = 50;
