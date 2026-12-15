export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getStripe } from '@/lib/stripe/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';

/**
 * Opens the Stripe Customer Portal so users can view past payments and update
 * their payment methods. Requires a stripe_customer_id on the profile, which is
 * set by the webhook on the first successful checkout.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const customerId = auth.profile.stripe_customer_id;
  if (!customerId) {
    return NextResponse.json(
      { error: 'No billing account found. Make a purchase first.' },
      { status: 404 }
    );
  }

  const stripe = getStripe();
  const portal = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${request.nextUrl.origin}/profile`,
  });

  return NextResponse.json({ url: portal.url });
}
