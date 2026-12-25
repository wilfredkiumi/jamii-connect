const STORAGE_KEY = 'invite_ref';

/** Keeps an invite code until the new member's first signed-in moment. */
export function rememberInvite(code: string) {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Storage unavailable (private mode): the invite just won't be credited.
  }
}

/**
 * Claims a remembered invite. Needs a signed-in session, so call it after
 * sign-in rather than at sign-up (sign-up always waits on email verification).
 */
export async function claimPendingInvitation() {
  let code: string | null = null;
  try {
    code = localStorage.getItem(STORAGE_KEY);
  } catch {
    return;
  }
  if (!code) return;
  try {
    const res = await fetch('/api/invitations/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    // Drop the code once the server has answered, whether or not it was valid.
    if (res.status < 500) localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Network error: keep the code and try again on the next sign-in.
  }
}

export interface ShareableInvite {
  code: string;
  status: string;
  /** Set on email invites, which are single-use and belong to one person. */
  invitee_email: string | null;
}

/** The member's reusable share link code, never an email invite's single-use one. */
export function shareCode(invitations: ShareableInvite[] | undefined): string | undefined {
  return invitations?.find((i) => i.status === 'pending' && !i.invitee_email)?.code;
}
