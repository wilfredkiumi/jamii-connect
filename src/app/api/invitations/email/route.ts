export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { createEmailInvitation, deleteUnsentInvitation, EMAIL_INVITES_PER_DAY } from '@/lib/db/invitations';
import { emailEnabled, sendEmail } from '@/lib/email/send';
import { appBase, inviteEmail } from '@/lib/email/templates';
import { requireTrusted } from '@/lib/trust/guard';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const REASONS: Record<string, { status: number; error: string }> = {
  already_member: { status: 409, error: 'That person is already on Join Jamii. Search for them in Connections.' },
  already_invited: { status: 409, error: 'You invited this address in the last 7 days.' },
  daily_limit: { status: 429, error: `You can email up to ${EMAIL_INVITES_PER_DAY} invites a day. Share your link for more.` },
};

// Emails a branded, single-use invite to one address.
export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const limited = await requireTrusted(auth.profile, 'send email invites');
  if (limited) return limited;
  if (!emailEnabled()) {
    return NextResponse.json({ error: 'Email invites are not switched on yet. Share your link instead.' }, { status: 503 });
  }

  const body = await request.json().catch(() => ({}));
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 300) || null : null;
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }
  if (email.toLowerCase() === auth.profile.email?.toLowerCase()) {
    return NextResponse.json({ error: 'That’s your own address.' }, { status: 400 });
  }
  // A note with a link in it would turn invites into a spam channel.
  if (note && /(https?:\/\/|www\.|\.[a-z]{2,}\/)/i.test(note)) {
    return NextResponse.json({ error: 'Please leave links out of your note.' }, { status: 400 });
  }

  const result = await createEmailInvitation(auth.profile.id, email, note);
  if (!result.ok) {
    const r = REASONS[result.reason];
    return NextResponse.json({ error: r.error, reason: result.reason }, { status: r.status });
  }

  const mail = inviteEmail({
    inviterName: auth.profile.full_name || auth.profile.username || '',
    inviteUrl: `${appBase()}/invite/${result.invitation.code}`,
    note,
  });
  const sent = await sendEmail({ to: email, ...mail });
  if (!sent) {
    await deleteUnsentInvitation(result.invitation.id);
    return NextResponse.json({ error: 'We couldn’t send that email. Try again shortly.' }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
