export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/db';
import { setDigestFrequency } from '@/lib/db/notifications';
import { clearMarketingTopics } from '@/lib/db/business';
import { withdrawNewsConsent } from '@/lib/db/news';
import { verifyUnsubscribeToken, type UnsubscribeKind } from '@/lib/email/unsubscribe';
import { appBase } from '@/lib/email/templates';

function kindOf(request: NextRequest): UnsubscribeKind {
  const k = request.nextUrl.searchParams.get('k');
  return k === 'sponsored' || k === 'news' ? k : 'digest';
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
  else if (kind === 'news') await withdrawNewsConsent(u);
  else await setDigestFrequency(u, 'off');
  return true;
}

// Link in the email: turn that kind of email off, then show a confirmation page.
export async function GET(request: NextRequest) {
  const ok = await unsubscribe(request);
  const params = new URLSearchParams();
  if (!ok) params.set('error', '1');
  const kind = kindOf(request);
  if (kind !== 'digest') params.set('k', kind);
  const qs = params.toString();
  return NextResponse.redirect(`${appBase()}/unsubscribed${qs ? `?${qs}` : ''}`, 303);
}

// One-click unsubscribe from mail clients (RFC 8058).
export async function POST(request: NextRequest) {
  const ok = await unsubscribe(request);
  return NextResponse.json({ ok }, { status: ok ? 200 : 400 });
}
