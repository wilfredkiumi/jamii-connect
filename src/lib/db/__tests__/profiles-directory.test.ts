import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ query: vi.fn(), queryOne: vi.fn() }));
vi.mock('../index', () => db);

import { getMemberProfile, listProfiles } from '../profiles';

describe('listProfiles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.query.mockResolvedValue([]);
  });

  it('only ever lists public profiles and never selects contact details', async () => {
    await listProfiles();
    const [sql] = db.query.mock.calls[0];
    expect(sql).toContain('is_public_profile = TRUE');
    expect(sql).not.toMatch(/email|whatsapp|cognito_sub/);
  });

  it('matches country of origin against heritage countries, and searches both countries', async () => {
    await listProfiles({ heritage: 'Nigeria', country: 'United Kingdom', q: 'nigeria' });
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toContain('unnest(heritage_countries)');
    expect(sql).toContain("array_to_string(heritage_countries, ' ') ILIKE");
    expect(params.slice(0, 3)).toEqual(['United Kingdom', 'Nigeria', '%nigeria%']);
  });

  it('puts people who share both countries first for a signed-in member', async () => {
    await listProfiles({ relevantTo: { country: 'United Kingdom', heritage_countries: ['Nigeria'] } });
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toMatch(/ORDER BY \(COALESCE\(heritage_countries && \$1::text\[\], FALSE\) AND COALESCE\(LOWER\(country\) = LOWER\(\$2\)/);
    expect(params).toEqual([['Nigeria'], 'United Kingdom', 20, 0]);
  });

  it('sends gender only to signed-in members', async () => {
    await listProfiles();
    expect(db.query.mock.calls[0][0]).toContain('NULL::text AS gender');
    await listProfiles({ signedIn: true });
    expect(db.query.mock.calls[1][0]).toMatch(/, gender, gender_description,/);
  });

  it('orders by newest when the member has set neither country', async () => {
    await listProfiles({ relevantTo: { country: null, heritage_countries: [] } });
    expect(db.query.mock.calls[0][0]).toContain('ORDER BY created_at DESC');
  });
});

describe('getMemberProfile', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows signed-out visitors public profiles only, with no connection lookup', async () => {
    await getMemberProfile('id-1', null);
    const [sql, params] = db.queryOne.mock.calls[0];
    expect(sql).toContain('NULL::text AS gender');
    expect(sql).toContain('is_public_profile IS TRUE');
    expect(sql).not.toContain('FROM connections');
    expect(params).toEqual(['id-1']);
  });
});
