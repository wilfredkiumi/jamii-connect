export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getPaymentBySession } from '@/lib/db/payments';

/** Back from an abandoned Checkout: to the listing hub for promotions, the event for tickets. */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const sessionId = request.nextUrl.searchParams.get('session_id');
  const payment = sessionId ? await getPaymentBySession(sessionId) : null;

  const dest = !payment
    ? '/?checkout=cancelled'
    : payment.product_type === 'event_ticket'
      ? `/events/${payment.reference_id}?checkout=cancelled`
      : '/my-listings?checkout=cancelled';

  return NextResponse.redirect(new URL(dest, origin));
}
