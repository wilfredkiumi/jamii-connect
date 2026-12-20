import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ query: vi.fn(), queryOne: vi.fn() }));
vi.mock('../index', () => db);

import { confirmPhoneVerification, startPhoneVerification, vouchFor } from '../trust';

const trustedVoucher = {
  id: 'voucher',
  is_admin: false,
  trusted_at: '2026-12-01',
  vouched_at: null,
  phone_verified_at: null,
  needs_vouch: false,
  created_at: '2026-11-01',
  country: 'United Kingdom',
};

describe('vouchFor', () => {
  beforeEach(() => vi.resetAllMocks());

  it('refuses self-vouches and untrusted vouchers', async () => {
    expect(await vouchFor(trustedVoucher, 'voucher')).toEqual({ ok: false, reason: 'self' });
    db.queryOne.mockResolvedValueOnce({ n: 0 }); // established connections
    const fresh = { ...trustedVoucher, trusted_at: null, created_at: new Date().toISOString() };
    expect(await vouchFor(fresh, 'newbie')).toEqual({ ok: false, reason: 'not_trusted' });
  });

  it('caps vouches a week for members', async () => {
    db.queryOne.mockResolvedValueOnce({ n: 10 });
    expect(await vouchFor(trustedVoucher, 'newbie')).toEqual({ ok: false, reason: 'weekly_limit' });
  });

  it('records the vouch and unlocks the member the first time', async () => {
    db.queryOne
      .mockResolvedValueOnce({ n: 2 }) // vouches this week
      .mockResolvedValueOnce({ id: 'newbie' }) // vouchee exists
      .mockResolvedValueOnce({ id: 'newbie' }); // vouched_at set
    expect(await vouchFor(trustedVoucher, 'newbie', 'invite_link')).toEqual({ ok: true, first: true });
    expect(db.query.mock.calls[0][1]).toEqual(['voucher', 'newbie', 'invite_link']);
  });

  it('lets admins vouch without a cap', async () => {
    db.queryOne.mockResolvedValueOnce({ id: 'newbie' }).mockResolvedValueOnce(null);
    expect(await vouchFor({ ...trustedVoucher, is_admin: true }, 'newbie')).toEqual({ ok: true, first: false });
    expect(db.query.mock.calls[0][1]).toEqual(['voucher', 'newbie', 'admin']);
  });
});

describe('phone verification', () => {
  beforeEach(() => vi.resetAllMocks());

  it('refuses a number another account has', async () => {
    db.queryOne.mockResolvedValueOnce({ id: 'someone-else' });
    expect(await startPhoneVerification('me', '+447400123456', '123456')).toEqual({ ok: false, reason: 'taken' });
  });

  it('rate-limits codes', async () => {
    db.queryOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ mine: 3, number: 0 });
    expect(await startPhoneVerification('me', '+447400123456', '123456')).toEqual({ ok: false, reason: 'rate_limited' });
  });

  it('stores only a hash of the code and checks it on confirm', async () => {
    db.queryOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ mine: 0, number: 0 }).mockResolvedValueOnce({ id: 'v1' });
    await startPhoneVerification('me', '+447400123456', '123456');
    const [, params] = db.queryOne.mock.calls[2];
    expect(params[2]).toMatch(/^[0-9a-f]{64}$/);
    expect(params).not.toContain('123456');

    db.queryOne.mockResolvedValueOnce({ id: 'v1', phone_number: '+447400123456', code_hash: params[2], attempts: 0, expired: false });
    expect(await confirmPhoneVerification('me', '654321')).toEqual({ ok: false, reason: 'wrong_code' });
    expect(db.query.mock.calls.at(-1)![0]).toMatch(/attempts = attempts \+ 1/);

    db.queryOne.mockResolvedValueOnce({ id: 'v1', phone_number: '+447400123456', code_hash: params[2], attempts: 1, expired: false });
    expect(await confirmPhoneVerification('me', '123456')).toEqual({ ok: true, phone_number: '+447400123456' });
  });

  it('stops after too many wrong codes or when expired', async () => {
    db.queryOne.mockResolvedValueOnce({ id: 'v1', phone_number: 'x', code_hash: 'h', attempts: 5, expired: false });
    expect(await confirmPhoneVerification('me', '123456')).toEqual({ ok: false, reason: 'too_many_attempts' });
    db.queryOne.mockResolvedValueOnce({ id: 'v1', phone_number: 'x', code_hash: 'h', attempts: 0, expired: true });
    expect(await confirmPhoneVerification('me', '123456')).toEqual({ ok: false, reason: 'expired' });
  });

  it('reports a number taken in a race', async () => {
    const { createHash } = await import('crypto');
    const hash = createHash('sha256').update('me:123456').digest('hex');
    db.queryOne.mockResolvedValueOnce({ id: 'v1', phone_number: '+447400123456', code_hash: hash, attempts: 0, expired: false });
    db.query.mockRejectedValueOnce(Object.assign(new Error('dup'), { code: '23505' }));
    expect(await confirmPhoneVerification('me', '123456')).toEqual({ ok: false, reason: 'taken' });
  });
});
