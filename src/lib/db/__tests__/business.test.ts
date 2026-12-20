import { beforeEach, describe, expect, it, vi } from 'vitest';

const client = vi.hoisted(() => ({ query: vi.fn(), release: vi.fn() }));
const db = vi.hoisted(() => ({ query: vi.fn(), queryOne: vi.fn(), default: { connect: vi.fn() } }));
vi.mock('../index', () => db);

import { confirmBusinessEmail, reviewBusiness, saveApplication, setMarketingTopics } from '../business';

const app = {
  company_name: 'Equity Bank',
  website: 'https://equitybank.co.ke',
  domain: 'equitybank.co.ke',
  work_email: 'diaspora@equitybank.co.ke',
  category: 'banking',
};

describe('saveApplication', () => {
  beforeEach(() => vi.resetAllMocks());

  it('locks applications that are pending or approved', async () => {
    db.queryOne.mockResolvedValueOnce({ status: 'pending' });
    expect(await saveApplication('me', app)).toEqual({ ok: false, reason: 'locked' });
  });

  it('refuses a domain another account already represents', async () => {
    db.queryOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ profile_id: 'other' });
    expect(await saveApplication('me', app)).toEqual({ ok: false, reason: 'domain_taken' });
  });

  it('saves a draft and resets verification when the email changes', async () => {
    db.queryOne.mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce({ profile_id: 'me', status: 'draft' });
    const out = await saveApplication('me', app);
    expect(out.ok).toBe(true);
    expect(db.queryOne.mock.calls[2][0]).toMatch(/email_verified_at = CASE WHEN business_profiles.work_email = EXCLUDED.work_email/);
  });
});

describe('confirmBusinessEmail', () => {
  beforeEach(() => vi.resetAllMocks());

  it('refuses a code once the application email has changed', async () => {
    const { createHash } = await import('crypto');
    const hash = createHash('sha256').update('business:me:123456').digest('hex');
    db.queryOne
      .mockResolvedValueOnce({ id: 'v1', email: 'old@equitybank.co.ke', code_hash: hash, attempts: 0, expired: false })
      .mockResolvedValueOnce(null);
    expect(await confirmBusinessEmail('me', '123456')).toEqual({ ok: false, reason: 'email_changed' });
  });

  it('counts wrong codes', async () => {
    db.queryOne.mockResolvedValueOnce({ id: 'v1', email: 'x', code_hash: 'nope', attempts: 0, expired: false });
    expect(await confirmBusinessEmail('me', '123456')).toEqual({ ok: false, reason: 'wrong_code' });
    expect(db.query.mock.calls[0][0]).toMatch(/attempts = attempts \+ 1/);
  });
});

describe('reviewBusiness', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.default.connect.mockResolvedValue(client);
  });

  it('approving makes the account a trusted business', async () => {
    client.query.mockImplementation(async (sql: string) =>
      /UPDATE business_profiles/.test(sql) ? { rows: [{ profile_id: 'biz', status: 'approved' }] } : { rows: [] }
    );
    expect(await reviewBusiness('biz', 'approve', 'admin', null)).toMatchObject({ status: 'approved' });
    const sqls = client.query.mock.calls.map(([s]) => s as string);
    expect(sqls.some((s) => /account_type = 'business', trusted_at = COALESCE/.test(s))).toBe(true);
    expect(sqls).toContain('COMMIT');
  });

  it('suspending removes the business label and trust', async () => {
    client.query.mockImplementation(async (sql: string) =>
      /UPDATE business_profiles/.test(sql) ? { rows: [{ profile_id: 'biz', status: 'suspended' }] } : { rows: [] }
    );
    await reviewBusiness('biz', 'suspend', 'admin', 'complaints');
    expect(client.query.mock.calls.some(([s]) => /account_type = 'individual', trusted_at = NULL/.test(s as string))).toBe(true);
  });

  it('does nothing when the application is not in a state for that decision', async () => {
    client.query.mockImplementation(async () => ({ rows: [] }));
    expect(await reviewBusiness('biz', 'reject', 'admin', 'x')).toBeNull();
    expect(client.query.mock.calls.map(([s]) => s)).toContain('ROLLBACK');
  });
});

describe('setMarketingTopics', () => {
  it('records consent time only when topics are on', async () => {
    db.queryOne.mockResolvedValueOnce({ marketing_topics: ['banking'] });
    expect(await setMarketingTopics('me', ['banking'])).toEqual(['banking']);
    expect(db.queryOne.mock.calls.at(-1)![0]).toMatch(/marketing_consent_at = CASE WHEN cardinality/);
  });
});
