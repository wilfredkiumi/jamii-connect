export const dynamic = 'force-dynamic';
export const maxDuration = 60;

import { NextRequest, NextResponse } from 'next/server';
import { emailEnabled } from '@/lib/email/send';
import { runSignupReminders } from '@/lib/signup-reminders';

// Vercel Cron calls this daily (see vercel.json) with the CRON_SECRET bearer.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (process.env.SIGNUP_REMINDERS_ENABLED !== 'true' || !emailEnabled()) {
    return NextResponse.json({ skipped: 'signup reminders disabled' });
  }
  const result = await runSignupReminders();
  console.log('[signup-reminders] run', result);
  return NextResponse.json(result);
}
