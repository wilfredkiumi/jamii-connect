import { beforeEach, describe, expect, it, vi } from 'vitest';

const header = vi.hoisted(() => ({ value: null as string | null }));
const verify = vi.hoisted(() => vi.fn());
const db = vi.hoisted(() => ({
  getProfileBySub: vi.fn(),
  createProfile: vi.fn(),
  relinkProfileByEmail: vi.fn(),
}));
const amplifyRunner = vi.hoisted(() => vi.fn());

vi.mock('next/headers', () => ({
  cookies: vi.fn(),
  headers: async () => ({ get: (name: string) => (name === 'authorization' ? header.value : null) }),
}));
vi.mock('aws-jwt-verify', () => ({ CognitoJwtVerifier: { create: () => ({ verify }) } }));
vi.mock('@aws-amplify/adapter-nextjs', () => ({
  createServerRunner: () => ({ runWithAmplifyServerContext: amplifyRunner }),
}));
vi.mock('aws-amplify/auth/server', () => ({ fetchAuthSession: vi.fn(), getCurrentUser: vi.fn() }));
vi.mock('@/lib/db/profiles', () => db);

import { getAuthenticatedUser } from '../verify-token';

describe('getAuthenticatedUser with a Bearer token (mobile app)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    header.value = null;
  });

  it('returns the existing profile for a valid ID token without reading cookies', async () => {
    header.value = 'Bearer good.token';
    verify.mockResolvedValue({ sub: 'sub-1', email: 'a@example.com' });
    db.getProfileBySub.mockResolvedValue({ id: 'p1' });

    await expect(getAuthenticatedUser()).resolves.toEqual({ cognitoSub: 'sub-1', profile: { id: 'p1' } });
    expect(verify).toHaveBeenCalledWith('good.token');
    expect(amplifyRunner).not.toHaveBeenCalled();
  });

  it('creates the profile from the token claims on first sign-in', async () => {
    header.value = 'Bearer new.token';
    verify.mockResolvedValue({ sub: 'sub-2', email: 'b@example.com', name: 'Amara', email_verified: true });
    db.getProfileBySub.mockResolvedValue(null);
    db.relinkProfileByEmail.mockResolvedValue(null);
    db.createProfile.mockResolvedValue({ id: 'p2' });

    await expect(getAuthenticatedUser()).resolves.toEqual({ cognitoSub: 'sub-2', profile: { id: 'p2' } });
    expect(db.createProfile).toHaveBeenCalledWith({ cognito_sub: 'sub-2', email: 'b@example.com', full_name: 'Amara' });
  });

  it('treats a token that fails verification as signed out, not as a cookie session', async () => {
    header.value = 'Bearer forged.token';
    verify.mockRejectedValue(new Error('bad signature'));

    await expect(getAuthenticatedUser()).resolves.toBeNull();
    expect(amplifyRunner).not.toHaveBeenCalled();
    expect(db.getProfileBySub).not.toHaveBeenCalled();
  });

  it('falls back to the website cookie session when there is no Bearer header', async () => {
    amplifyRunner.mockResolvedValueOnce({ userId: 'sub-3' });
    db.getProfileBySub.mockResolvedValue({ id: 'p3' });

    await expect(getAuthenticatedUser()).resolves.toEqual({ cognitoSub: 'sub-3', profile: { id: 'p3' } });
    expect(verify).not.toHaveBeenCalled();
  });
});
