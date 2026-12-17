export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getStripe, FEATURED_SERVICE_PRICE, FEATURED_JOB_PRICE } from '@/lib/stripe/server';
import { PAID_TICKETS_ENABLED } from '@/lib/features';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { createPayment } from '@/lib/db/payments';
import { getEvent } from '@/lib/db/events';
import { getService } from '@/lib/db/services';
import { getJob } from '@/lib/db/jobs';
import type { PaymentProductType } from '@/types/database';

/**
 * Creates a Stripe Checkout Session for one of three product types:
 *   - event_ticket: paid event registration
 *   - featured_service: 7-day featured placement on /services
 *   - featured_job: 30-day featured placement on /jobs
 *
 * The session id is persisted in `payments` with status 'pending'; the webhook
 * flips it to 'paid' and applies the promotion / creates the ticket.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body.product_type !== 'string') {
    return NextResponse.json({ error: 'product_type is required' }, { status: 400 });
  }

  const productType = body.product_type as PaymentProductType;
  const referenceId = body.reference_id as string | undefined;
  const quantity = Math.max(1, Math.min(10, Number(body.quantity) || 1));

  if (!referenceId) {
    return NextResponse.json({ error: 'reference_id is required' }, { status: 400 });
  }

  const origin = request.nextUrl.origin;
  const stripe = getStripe();

  let amount: number;
  let currency = 'gbp';
  let name: string;
  let description: string;

  if (productType === 'event_ticket') {
    if (!PAID_TICKETS_ENABLED) {
      return NextResponse.json(
        { error: 'Ticket sales are not available yet. Book through the organiser\'s link.' },
        { status: 400 }
      );
    }
    const event = await getEvent(referenceId);
    if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    if (event.is_free) {
      return NextResponse.json({ error: 'This event is free — no payment required' }, { status: 400 });
    }
    if (!event.price) {
      return NextResponse.json({ error: 'Event has no ticket price set' }, { status: 400 });
    }
    if (event.max_attendees && event.current_attendees + quantity > event.max_attendees) {
      return NextResponse.json({ error: 'Not enough tickets remaining' }, { status: 400 });
    }
    amount = Math.round(event.price * 100) * quantity;
    currency = (event.currency || 'gbp').toLowerCase();
    name = `Ticket: ${event.title}`;
    description = `${quantity} × ${event.title} — ${event.start_date}`;
  } else if (productType === 'featured_service') {
    const service = await getService(referenceId);
    if (!service) return NextResponse.json({ error: 'Service not found' }, { status: 404 });
    if (service.provider_id !== auth.profile.id) {
      return NextResponse.json({ error: 'You can only feature your own service' }, { status: 403 });
    }
    amount = FEATURED_SERVICE_PRICE;
    name = 'Featured Service Listing';
    description = `7-day featured placement for "${service.service_name}"`;
  } else if (productType === 'featured_job') {
    const job = await getJob(referenceId);
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    if (job.posted_by !== auth.profile.id) {
      return NextResponse.json({ error: 'You can only feature your own job' }, { status: 403 });
    }
    amount = FEATURED_JOB_PRICE;
    name = 'Featured Job Listing';
    description = `30-day featured placement for "${job.title}"`;
  } else {
    return NextResponse.json({ error: `Unknown product_type: ${productType}` }, { status: 400 });
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency,
          unit_amount: amount,
          product_data: { name, description: description ?? undefined },
        },
      },
    ],
    metadata: {
      product_type: productType,
      reference_id: referenceId,
      profile_id: auth.profile.id,
      quantity: String(quantity),
    },
    success_url: `${origin}/api/stripe/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/api/stripe/checkout/cancelled?session_id={CHECKOUT_SESSION_ID}`,
  });

  await createPayment({
    stripe_checkout_session_id: session.id,
    profile_id: auth.profile.id,
    product_type: productType,
    reference_id: referenceId,
    amount,
    currency,
  });

  return NextResponse.json({ url: session.url });
}
