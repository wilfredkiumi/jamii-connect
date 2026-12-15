export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getPaymentBySession } from '@/lib/db/payments';

/**
 * Redirect target after a successful Checkout. We don't trust the browser-side
 * status — the webhook is the source of truth — but we surface a friendly toast
 * via query params so the page can confirm the purchase.
 */
export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get('session_id');
  if (!sessionId) {
    return NextResponse.redirect(new URL('/?checkout=error', request.nextUrl.origin));
  }

  const payment = await getPaymentBySession(sessionId);
  const origin = request.nextUrl.origin;

  if (!payment) {
    return NextResponse.redirect(new URL('/?checkout=error', origin));
  }

  const dest =
    payment.product_type === 'event_ticket'
      ? `/events/${payment.reference_id}?checkout=paid`
      : payment.product_type === 'featured_service'
        ? `/services/${payment.reference_id}?checkout=featured`
        : `/jobs/${payment.reference_id}?checkout=featured`;

  return NextResponse.redirect(new URL(dest, origin));
}
