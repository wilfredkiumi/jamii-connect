import { describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ getTrustStatus: vi.fn() }));
vi.mock('@/lib/db/trust', () => db);

import { requireTrusted } from '../guard';
import type { Profile } from '@/types/database';

const limited = {
  trusted: false,
  phone_required: false,
  phone_verified: false,
  vouched: false,
  needs_vouch: true,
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
});
