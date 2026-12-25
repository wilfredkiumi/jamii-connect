import { describe, expect, it } from 'vitest';
import { shareCode } from '../invitations-client';

const link = { code: 'LINK2345', status: 'pending', invitee_email: null };
const emailed = { code: 'MAIL2345', status: 'pending', invitee_email: 'a@b.com' };
const joined = { code: 'DONE2345', status: 'claimed', invitee_email: null };

describe('shareCode', () => {
  it('returns the reusable link even when an email invite is newer', () => {
    expect(shareCode([emailed, joined, link])).toBe('LINK2345');
  });

  it('returns nothing when the member has only emailed invites', () => {
    expect(shareCode([emailed, joined])).toBeUndefined();
    expect(shareCode(undefined)).toBeUndefined();
  });
});
