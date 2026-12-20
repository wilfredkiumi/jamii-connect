export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/db';
import { setDigestFrequency } from '@/lib/db/notifications';
import { verifyUnsubscribeToken } from '@/lib/email/unsubscribe';
import { appBase } from '@/lib/email/templates';

async function unsubscribe(request: NextRequest): Promise<boolean> {
  const u = request.nextUrl.searchParams.get('u') ?? '';
  const t = request.nextUrl.searchParams.get('t') ?? '';
  if (!isUuid(u) || !t) return false;
  try {
    if (!verifyUnsubscribeToken(u, t)) return false;
  } catch {
    return false;
  }
  await setDigestFrequency(u, 'off');
  return true;
}

// Link in the email: turn the digest off, then show a confirmation page.
export async function GET(request: NextRequest) {
  const ok = await unsubscribe(request);
  return NextResponse.redirect(`${appBase()}/unsubscribed${ok ? '' : '?error=1'}`, 303);
}

// One-click unsubscribe from mail clients (RFC 8058).
export async function POST(request: NextRequest) {
  const ok = await unsubscribe(request);
  return NextResponse.json({ ok }, { status: ok ? 200 : 400 });
}
