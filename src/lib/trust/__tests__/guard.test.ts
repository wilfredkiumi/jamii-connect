import { describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ getTrustStatus: vi.fn() }));
vi.mock('@/lib/db/trust', () => db);

import { requireDiasporaLister, requireForumAccess, requireTrusted } from '../guard';
import type { Profile } from '@/types/database';

const limited = {
  trusted: false,
  phone_required: false,
  phone_verified: false,
  vouched: false,
  needs_vouch: true,
  residence_set: true,
  lives_in_home_country: false,
  connections: 0,
  connections_needed: 3,
  unlocks_at: null,
};

describe('requireTrusted', () => {
  it('lets trusted members through', async () => {
    db.getTrustStatus.mockResolvedValueOnce({ ...limited, trusted: true });
    expect(await requireTrusted({ id: 'me' } as Profile, 'post jobs')).toBeNull();
  });

  it('refuses limited members with what to do next', async () => {
    db.getTrustStatus.mockResolvedValueOnce(limited);
    const res = await requireTrusted({ id: 'me' } as Profile, 'post jobs');
    expect(res?.status).toBe(403);
    const body = await res!.json();
    expect(body.code).toBe('limited');
    expect(body.error).toMatch(/New members can’t post jobs yet\. Ask a member who knows you to vouch/);
  });

  it('tells home-country residents posting is for the diaspora', async () => {
    db.getTrustStatus.mockResolvedValueOnce({ ...limited, lives_in_home_country: true });
    const body = await (await requireTrusted({ id: 'me' } as Profile, 'post'))!.json();
    expect(body.error).toMatch(/Posting is for members living in the diaspora/);
  });
});

describe('requireDiasporaLister', () => {
  const trusted = { ...limited, trusted: true };
  const member = { id: 'me', is_admin: false, trusted_at: null, phone_verified_at: '2026-12-20' } as unknown as Profile;

  it('lets a trusted member with a diaspora mobile list', async () => {
    db.getTrustStatus.mockResolvedValueOnce(trusted);
    expect(await requireDiasporaLister({ ...member, phone_number: '+447400123456' }, 'list services')).toBeNull();
  });

  it('refuses a vouched member on a home-country number', async () => {
    db.getTrustStatus.mockResolvedValueOnce(trusted);
    const res = await requireDiasporaLister({ ...member, phone_number: '+254712345678' }, 'list services');
    expect(res?.status).toBe(403);
    expect((await res!.json()).code).toBe('diaspora_number_required');
  });

  it('refuses a trusted member with no verified number, but not grandfathered members', async () => {
    db.getTrustStatus.mockResolvedValueOnce(trusted);
    expect((await requireDiasporaLister({ ...member, phone_number: null }, 'post jobs'))?.status).toBe(403);
    db.getTrustStatus.mockResolvedValueOnce(trusted);
    expect(await requireDiasporaLister({ ...member, phone_number: null, trusted_at: '2026-12-01' }, 'post jobs')).toBeNull();
  });

  it('still refuses limited members first', async () => {
    db.getTrustStatus.mockResolvedValueOnce(limited);
    expect((await (await requireDiasporaLister({ ...member, phone_number: '+447400123456' }, 'post jobs'))!.json()).code).toBe('limited');
  });
});

describe('requireForumAccess', () => {
  const intro = { category_slug: 'general', forum_slug: 'introductions' };
  const housing = { category_slug: 'life-abroad', forum_slug: 'housing' };
  const me = { id: 'me' } as Profile;
  const newMember = { ...limited, needs_vouch: false };

  it('lets a new diaspora member post in Introductions but not elsewhere', async () => {
    db.getTrustStatus.mockResolvedValue(newMember);
    expect(await requireForumAccess(me, 'start forum topics', intro)).toBeNull();
    expect((await requireForumAccess(me, 'start forum topics', housing))?.status).toBe(403);
  });

  it.each([
    ['live in a home country', { lives_in_home_country: true }],
    ['have not said where they live', { residence_set: false }],
    ['need a vouch', { needs_vouch: true }],
  ])('still refuses members who %s', async (_, extra) => {
    db.getTrustStatus.mockResolvedValue({ ...newMember, ...extra });
    expect((await requireForumAccess(me, 'start forum topics', intro))?.status).toBe(403);
  });
});
