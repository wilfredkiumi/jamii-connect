export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/db';
import { setDigestFrequency } from '@/lib/db/notifications';
import { clearMarketingTopics } from '@/lib/db/business';
import { verifyUnsubscribeToken } from '@/lib/email/unsubscribe';
import { appBase } from '@/lib/email/templates';

function kindOf(request: NextRequest) {
  return request.nextUrl.searchParams.get('k') === 'sponsored' ? 'sponsored' : 'digest';
}

async function unsubscribe(request: NextRequest): Promise<boolean> {
  const u = request.nextUrl.searchParams.get('u') ?? '';
  const t = request.nextUrl.searchParams.get('t') ?? '';
  const kind = kindOf(request);
  if (!isUuid(u) || !t) return false;
  try {
    if (!verifyUnsubscribeToken(u, t, kind)) return false;
  } catch {
    return false;
  }
  if (kind === 'sponsored') await clearMarketingTopics(u);
  else await setDigestFrequency(u, 'off');
  return true;
}

// Link in the email: turn the digest off, then show a confirmation page.
export async function GET(request: NextRequest) {
  const ok = await unsubscribe(request);
  const params = new URLSearchParams();
  if (!ok) params.set('error', '1');
  if (kindOf(request) === 'sponsored') params.set('k', 'sponsored');
  const qs = params.toString();
  return NextResponse.redirect(`${appBase()}/unsubscribed${qs ? `?${qs}` : ''}`, 303);
}

// One-click unsubscribe from mail clients (RFC 8058).
export async function POST(request: NextRequest) {
  const ok = await unsubscribe(request);
  return NextResponse.json({ ok }, { status: ok ? 200 : 400 });
}
