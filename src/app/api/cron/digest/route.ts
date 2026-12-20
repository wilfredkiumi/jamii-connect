export const dynamic = 'force-dynamic';
export const maxDuration = 300;

import { NextRequest, NextResponse } from 'next/server';
import { emailEnabled } from '@/lib/email/send';
import { runDigests } from '@/lib/digest';

// Vercel Cron calls this daily (see vercel.json) with the CRON_SECRET bearer.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (process.env.DIGEST_ENABLED !== 'true' || !emailEnabled()) {
    return NextResponse.json({ skipped: 'digest disabled' });
  }
  const result = await runDigests();
  console.log('[digest] run', result);
  return NextResponse.json(result);
}
