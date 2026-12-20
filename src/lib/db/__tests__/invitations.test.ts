import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ query: vi.fn(), queryOne: vi.fn() }));
vi.mock('../index', () => db);

import { claimInvitation, createEmailInvitation } from '../invitations';

const link = { id: 'i1', code: 'ABCD2345', inviter_id: 'inviter', invitee_email: null, status: 'pending' };

describe('claimInvitation', () => {
  beforeEach(() => vi.resetAllMocks());

  it('keeps a share link reusable by recording a separate claimed row', async () => {
    db.queryOne
      .mockResolvedValueOnce(link) // the link
      .mockResolvedValueOnce(null) // not credited before
      .mockResolvedValueOnce(null) // code clash check
      .mockResolvedValueOnce({ id: 'new', status: 'claimed' });
    const out = await claimInvitation('abcd2345', 'newbie', 'New@X.com');
    expect(out).toEqual({ id: 'new', status: 'claimed' });
    const [sql, params] = db.queryOne.mock.calls[3];
    expect(sql).toMatch(/INSERT INTO invitations/);
    expect(params).toEqual([expect.any(String), 'inviter', 'new@x.com', 'newbie', 'link:ABCD2345']);
    expect(db.queryOne.mock.calls.some(([s]) => /UPDATE invitations/.test(s))).toBe(false);
  });

  it('marks an email invite itself as claimed', async () => {
    db.queryOne
      .mockResolvedValueOnce({ ...link, invitee_email: 'a@b.com' })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'i1', status: 'claimed' });
    await claimInvitation('ABCD2345', 'newbie');
    expect(db.queryOne.mock.calls[2][0]).toMatch(/UPDATE invitations/);
  });

  it('never credits someone to themselves or twice', async () => {
    db.queryOne.mockResolvedValueOnce({ ...link, inviter_id: 'newbie' });
    expect(await claimInvitation('ABCD2345', 'newbie')).toBeNull();
    db.queryOne.mockResolvedValueOnce(link).mockResolvedValueOnce({ id: 'earlier' });
    expect(await claimInvitation('ABCD2345', 'newbie')).toBeNull();
  });
});

describe('createEmailInvitation', () => {
  beforeEach(() => vi.resetAllMocks());

  it('refuses existing members, repeats and the daily limit', async () => {
    db.queryOne.mockResolvedValueOnce({ id: 'member' });
    expect(await createEmailInvitation('me', 'A@B.com', null)).toEqual({ ok: false, reason: 'already_member' });

    db.queryOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'recent' });
    expect(await createEmailInvitation('me', 'a@b.com', null)).toEqual({ ok: false, reason: 'already_invited' });

    db.queryOne.mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce({ n: 20 });
    expect(await createEmailInvitation('me', 'a@b.com', null)).toEqual({ ok: false, reason: 'daily_limit' });
  });
});
