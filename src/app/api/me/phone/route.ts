export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import {
  CODE_TTL_MINUTES,
  confirmPhoneVerification,
  deletePhoneVerification,
  markNeedsVouch,
  newCode,
  startPhoneVerification,
} from '@/lib/db/trust';
import { checkPhone, maskPhone } from '@/lib/trust/phone';
import { geoPolicy, isHomeCountry } from '@/lib/trust/config';
import { sendSms, smsEnabled } from '@/lib/sms/send';

const startSchema = z.object({ phone: z.string().min(6).max(32) });
const confirmSchema = z.object({ code: z.string().regex(/^\d{6}$/) });

const START_ERRORS = {
  invalid: [400, 'That doesn’t look like a valid phone number. Include the country code, e.g. +44 7400 123456.'],
  not_mobile: [400, 'Please use a mobile number. Virtual, VoIP and landline numbers can’t be used.'],
  home_country: [403, 'Join Jamii is for the diaspora, so we can’t accept numbers from that country yet. Use the mobile number you have where you live now.'],
  taken: [409, 'That number is already linked to another Join Jamii account.'],
  rate_limited: [429, 'Too many codes requested. Wait a few minutes and try again.'],
  unavailable: [503, 'Phone verification isn’t switched on yet.'],
  send_failed: [502, 'We couldn’t send the text. Check the number and try again.'],
} as const;

const CONFIRM_ERRORS = {
  no_code: [400, 'Request a code first.'],
  expired: [400, 'That code has expired. Request a new one.'],
  too_many_attempts: [429, 'Too many wrong codes. Request a new one.'],
  wrong_code: [400, 'That code isn’t right. Check the text and try again.'],
  taken: [409, 'That number is already linked to another Join Jamii account.'],
} as const;

function fail(table: Record<string, readonly [number, string]>, reason: string) {
  const [status, error] = table[reason];
  return NextResponse.json({ error, reason }, { status });
}

/** Sends a 6-digit code by SMS to the number given. */
export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!smsEnabled()) return fail(START_ERRORS, 'unavailable');

  const parsed = startSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(START_ERRORS, 'invalid');

  const phone = checkPhone(parsed.data.phone);
  if (!phone.ok) return fail(START_ERRORS, phone.reason);
  if (geoPolicy() === 'block' && isHomeCountry(phone.country)) return fail(START_ERRORS, 'home_country');

  const code = newCode();
  const started = await startPhoneVerification(auth.profile.id, phone.e164, code);
  if (!started.ok) return fail(START_ERRORS, started.reason);

  const sent = await sendSms(phone.e164, `${code} is your Join Jamii code. It expires in ${CODE_TTL_MINUTES} minutes. Don't share it.`);
  if (!sent) {
    await deletePhoneVerification(started.id);
    return fail(START_ERRORS, 'send_failed');
  }
  return NextResponse.json({ ok: true, phone: maskPhone(phone.e164) });
}

/** Checks the code and links the number to the account. */
export async function PUT(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = confirmSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(CONFIRM_ERRORS, 'wrong_code');

  const result = await confirmPhoneVerification(auth.profile.id, parsed.data.code);
  if (!result.ok) return fail(CONFIRM_ERRORS, result.reason);

  // A home-country number is a soft signal: they get in, but need a vouch.
  const country = checkPhone(result.phone_number);
  if (geoPolicy() === 'flag' && country.ok && isHomeCountry(country.country)) {
    await markNeedsVouch(auth.profile.id);
  }
  return NextResponse.json({ ok: true, phone: maskPhone(result.phone_number) });
}
