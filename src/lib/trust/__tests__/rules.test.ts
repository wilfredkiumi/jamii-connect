import { afterEach, describe, expect, it, vi } from 'vitest';
import { evaluateTrust, type TrustInputs } from '../rules';
import { checkPhone, maskPhone } from '../phone';
import { geoPolicy, isHomeCountry } from '../config';

const NOW = new Date('2026-12-20T12:00:00Z').getTime();
const DAY = 24 * 60 * 60 * 1000;
const base: TrustInputs = {
  is_admin: false,
  trusted_at: null,
  vouched_at: null,
  phone_verified_at: null,
  needs_vouch: false,
  created_at: new Date(NOW - DAY).toISOString(),
  country: 'United Kingdom',
  established_connections: 0,
};

afterEach(() => vi.unstubAllEnvs());

describe('evaluateTrust', () => {
  it('starts a new member limited', () => {
    expect(evaluateTrust(base, NOW).trusted).toBe(false);
  });

  it('trusts admins and grandfathered members', () => {
    expect(evaluateTrust({ ...base, is_admin: true }, NOW).trusted).toBe(true);
    expect(evaluateTrust({ ...base, trusted_at: '2026-12-01' }, NOW).trusted).toBe(true);
  });

  it('unlocks with a vouch, 3 connections or 7 days', () => {
    expect(evaluateTrust({ ...base, vouched_at: '2026-12-20' }, NOW).trusted).toBe(true);
    expect(evaluateTrust({ ...base, established_connections: 3 }, NOW).trusted).toBe(true);
    expect(evaluateTrust({ ...base, established_connections: 2 }, NOW).trusted).toBe(false);
    expect(evaluateTrust({ ...base, created_at: new Date(NOW - 7 * DAY).toISOString() }, NOW).trusted).toBe(true);
  });

  it('only a vouch unlocks a member flagged from a home country', () => {
    const flagged = { ...base, needs_vouch: true, established_connections: 10, created_at: '2026-01-01' };
    expect(evaluateTrust(flagged, NOW).trusted).toBe(false);
    expect(evaluateTrust(flagged, NOW).unlocks_at).toBeNull();
    expect(evaluateTrust({ ...flagged, vouched_at: '2026-12-20' }, NOW).trusted).toBe(true);
  });

  it('never lets someone living in a home country post, even when vouched', () => {
    const inUganda = { ...base, country: 'Uganda', vouched_at: '2026-12-20', established_connections: 5 };
    const status = evaluateTrust(inUganda, NOW);
    expect(status.trusted).toBe(false);
    expect(status.lives_in_home_country).toBe(true);
    // Grandfathered members and admins are exempt.
    expect(evaluateTrust({ ...inUganda, trusted_at: '2026-12-01' }, NOW).trusted).toBe(true);
  });

  it('needs the country they live in', () => {
    const status = evaluateTrust({ ...base, country: null, vouched_at: '2026-12-20' }, NOW);
    expect(status.trusted).toBe(false);
    expect(status.residence_set).toBe(false);
  });

  it('needs a verified phone on every path when phone verification is on', () => {
    vi.stubEnv('PHONE_VERIFICATION_ENABLED', 'true');
    const vouched = { ...base, vouched_at: '2026-12-20' };
    expect(evaluateTrust(vouched, NOW).trusted).toBe(false);
    expect(evaluateTrust({ ...vouched, phone_verified_at: '2026-12-20' }, NOW).trusted).toBe(true);
    // Grandfathered members don't have to add one.
    expect(evaluateTrust({ ...base, trusted_at: '2026-12-01' }, NOW).trusted).toBe(true);
  });
});

describe('checkPhone', () => {
  it('accepts mobiles and normalises to E.164', () => {
    expect(checkPhone('07400 123456')).toEqual({ ok: true, e164: '+447400123456', country: 'GB' });
    expect(checkPhone('+254 712 345678')).toEqual({ ok: true, e164: '+254712345678', country: 'KE' });
  });

  it('refuses VoIP, personal, toll-free and landline numbers', () => {
    expect(checkPhone('+447012345678')).toEqual({ ok: false, reason: 'not_mobile' }); // UK 070 personal number
    expect(checkPhone('+18005551234')).toEqual({ ok: false, reason: 'not_mobile' });
    expect(checkPhone('+442071234567')).toEqual({ ok: false, reason: 'not_mobile' });
    expect(checkPhone('+445612345678')).toEqual({ ok: false, reason: 'not_mobile' }); // UK 056 VoIP
  });

  it('refuses nonsense', () => {
    expect(checkPhone('12345')).toEqual({ ok: false, reason: 'invalid' });
  });

  it('masks numbers for display', () => {
    expect(maskPhone('+447400123456')).toBe('+44 •••• ••3456');
  });
});

describe('country settings', () => {
  it('defaults to flagging African and Caribbean countries', () => {
    expect(geoPolicy()).toBe('flag');
    expect(isHomeCountry('KE')).toBe(true);
    expect(isHomeCountry('jm')).toBe(true);
    expect(isHomeCountry('GB')).toBe(false);
    expect(isHomeCountry(null)).toBe(false);
  });

  it('reads GEO_POLICY and HOME_COUNTRIES', () => {
    vi.stubEnv('GEO_POLICY', 'block');
    vi.stubEnv('HOME_COUNTRIES', 'ke, ng');
    expect(geoPolicy()).toBe('block');
    expect(isHomeCountry('NG')).toBe(true);
    expect(isHomeCountry('GH')).toBe(false);
  });
});
