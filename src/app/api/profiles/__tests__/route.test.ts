import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const auth = vi.hoisted(() => ({ getAuthenticatedUser: vi.fn() }));
const profiles = vi.hoisted(() => ({ listProfiles: vi.fn(), getMemberProfile: vi.fn() }));
const photos = vi.hoisted(() => ({ listMemberPhotos: vi.fn() }));
vi.mock('@/lib/auth/verify-token', () => auth);
vi.mock('@/lib/db/profiles', () => profiles);
vi.mock('@/lib/db/photos', () => photos);
vi.mock('@/lib/db', () => ({ query: vi.fn(), queryOne: vi.fn() }));

import { GET as list } from '../route';
import { GET as one } from '../[id]/route';

const ID = '11111111-2222-4333-8444-555555555555';
const req = (url: string) => new NextRequest(new URL(url, 'http://x'));
const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe('member directory and public profiles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    profiles.listProfiles.mockResolvedValue([{ id: 'p1' }, { id: 'p2' }]);
    profiles.getMemberProfile.mockResolvedValue({ id: ID, full_name: 'Wilfred' });
    photos.listMemberPhotos.mockResolvedValue([{ id: 'ph1' }]);
  });

  it('lists public profiles to signed-out visitors', async () => {
    auth.getAuthenticatedUser.mockResolvedValue(null);
    const res = await list(req('/api/profiles?q=wilfred'));
    expect(res.status).toBe(200);
    expect(await res.json()).toHaveLength(2);
    expect(profiles.listProfiles).toHaveBeenCalledWith(expect.objectContaining({ q: 'wilfred', relevantTo: undefined }));
  });

  it('filters by where people live and where they are from', async () => {
    auth.getAuthenticatedUser.mockResolvedValue(null);
    await list(req('/api/profiles?country=United%20Kingdom&heritage=Nigeria'));
    expect(profiles.listProfiles).toHaveBeenCalledWith(
      expect.objectContaining({ country: 'United Kingdom', heritage: 'Nigeria' })
    );
  });

  it('ranks people like a signed-in member first and leaves them out of their own list', async () => {
    auth.getAuthenticatedUser.mockResolvedValue({
      profile: { id: 'p1', country: 'United Kingdom', heritage_countries: ['Nigeria'] },
    });
    const res = await list(req('/api/profiles'));
    expect(await res.json()).toEqual([{ id: 'p2' }]);
    expect(profiles.listProfiles).toHaveBeenCalledWith(
      expect.objectContaining({ relevantTo: { country: 'United Kingdom', heritage_countries: ['Nigeria'] } })
    );
  });

  it('includes the member in their own search results', async () => {
    auth.getAuthenticatedUser.mockResolvedValue({ profile: { id: 'p1', country: null, heritage_countries: [] } });
    const res = await list(req('/api/profiles?q=wilfred'));
    expect(await res.json()).toEqual([{ id: 'p1' }, { id: 'p2' }]);
  });

  it('shows a public profile to signed-out visitors, without the photo gallery', async () => {
    auth.getAuthenticatedUser.mockResolvedValue(null);
    const res = await one(req(`/api/profiles/${ID}`), params(ID));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: ID, full_name: 'Wilfred', photos: [] });
    expect(profiles.getMemberProfile).toHaveBeenCalledWith(ID, null);
    expect(photos.listMemberPhotos).not.toHaveBeenCalled();
  });

  it('answers 404 when the profile is private or missing', async () => {
    auth.getAuthenticatedUser.mockResolvedValue(null);
    profiles.getMemberProfile.mockResolvedValue(null);
    expect((await one(req(`/api/profiles/${ID}`), params(ID))).status).toBe(404);
    expect((await one(req('/api/profiles/nope'), params('nope'))).status).toBe(404);
  });

  it('includes photos for signed-in members', async () => {
    auth.getAuthenticatedUser.mockResolvedValue({ profile: { id: 'p9', is_admin: false } });
    const res = await one(req(`/api/profiles/${ID}`), params(ID));
    expect((await res.json()).photos).toEqual([{ id: 'ph1' }]);
    expect(profiles.getMemberProfile).toHaveBeenCalledWith(ID, { id: 'p9', is_admin: false });
  });
});
