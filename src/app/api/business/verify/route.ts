export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import {
  confirmBusinessEmail,
  deleteBusinessEmailVerification,
  getBusiness,
  newBusinessCode,
  startBusinessEmailVerification,
} from '@/lib/db/business';
import { emailEnabled, sendEmail } from '@/lib/email/send';
import { businessCodeEmail } from '@/lib/email/templates';

const CONFIRM_ERRORS = {
  no_code: 'Send yourself a code first.',
  expired: 'That code has expired. Send a new one.',
  too_many_attempts: 'Too many wrong codes. Send a new one.',
  wrong_code: 'That code isn’t right.',
  email_changed: 'Your work email changed since that code was sent. Send a new one.',
} as const;

/** Emails a 6-digit code to the application's work email. */
export async function POST() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!emailEnabled()) return NextResponse.json({ error: 'Email isn’t switched on yet.' }, { status: 503 });

  const business = await getBusiness(auth.profile.id);
  if (!business) return NextResponse.json({ error: 'Save your application first.' }, { status: 400 });
  if (business.email_verified_at) return NextResponse.json({ ok: true, already: true });

  const code = newBusinessCode();
  const started = await startBusinessEmailVerification(auth.profile.id, business.work_email, code);
  if (!started.ok) return NextResponse.json({ error: 'Too many codes. Try again in an hour.' }, { status: 429 });

  const sent = await sendEmail({ to: business.work_email, ...businessCodeEmail({ code, companyName: business.company_name }) });
  if (!sent) {
    await deleteBusinessEmailVerification(started.id);
    return NextResponse.json({ error: 'We couldn’t send the email. Check the address and try again.' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}

/** Checks the code. */
export async function PUT(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const parsed = z.object({ code: z.string().regex(/^\d{6}$/) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: CONFIRM_ERRORS.wrong_code }, { status: 400 });

  const result = await confirmBusinessEmail(auth.profile.id, parsed.data.code);
  if (!result.ok) return NextResponse.json({ error: CONFIRM_ERRORS[result.reason], reason: result.reason }, { status: 400 });
  return NextResponse.json({ ok: true });
}
