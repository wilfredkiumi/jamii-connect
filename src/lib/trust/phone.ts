import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/max';

export type PhoneCheck =
  | { ok: true; e164: string; country: string | null }
  | { ok: false; reason: 'invalid' | 'not_mobile' };

/**
 * Types that can't be tied to one person's SIM: VoIP, personal/"follow me"
 * numbers (UK 070), pagers, toll-free, premium and shared-cost lines. Landlines
 * are out too, as they can't receive the code. Classified by number range, so
 * a VoIP app on a ported mobile number still gets through; the one-account-
 * per-number rule and vouching cover that.
 */
const ALLOWED_TYPES = new Set(['MOBILE', 'FIXED_LINE_OR_MOBILE']);

export function checkPhone(input: string, defaultCountry: CountryCode = 'GB'): PhoneCheck {
  const parsed = parsePhoneNumberFromString(input.trim(), defaultCountry);
  if (!parsed || !parsed.isValid()) return { ok: false, reason: 'invalid' };
  const type = parsed.getType();
  if (!type || !ALLOWED_TYPES.has(type)) return { ok: false, reason: 'not_mobile' };
  return { ok: true, e164: parsed.number, country: parsed.country ?? null };
}

/** "+447400123456" -> "+44 •••• ••3456", for showing a member their own number. */
export function maskPhone(e164: string): string {
  const parsed = parsePhoneNumberFromString(e164);
  const last = e164.slice(-4);
  return parsed ? `+${parsed.countryCallingCode} •••• ••${last}` : `••••${last}`;
}
