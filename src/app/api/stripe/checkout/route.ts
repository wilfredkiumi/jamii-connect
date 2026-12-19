export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getStripe } from '@/lib/stripe/server';
import { PROMOTIONS, promotionEnd } from '@/lib/promotions';
import { PAID_TICKETS_ENABLED } from '@/lib/features';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { createPayment } from '@/lib/db/payments';
import { getEvent } from '@/lib/db/events';
import { getService } from '@/lib/db/services';
import { getJob } from '@/lib/db/jobs';
import { UUID } from '@/lib/api/content-routes';
import type { PaymentProductType } from '@/types/database';

/**
 * Creates a Stripe Checkout Session for one of these product types:
 *   - event_ticket: paid event registration (behind NEXT_PUBLIC_PAID_TICKETS)
 *   - featured_service / featured_job / featured_event: paid placement at the
 *     top of the directory; prices and durations are in @/lib/promotions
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

  if (!referenceId || !UUID.test(referenceId)) {
    return NextResponse.json({ error: 'reference_id must be a listing id' }, { status: 400 });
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
      return NextResponse.json({ error: 'You can only promote your own service' }, { status: 403 });
    }
    if (!service.is_active) {
      return NextResponse.json({ error: 'Turn the listing back on before promoting it' }, { status: 400 });
    }
    const p = PROMOTIONS.service;
    amount = p.amount;
    name = p.label;
    description = `${p.days} days at the top of Services for "${service.service_name}"`;
  } else if (productType === 'featured_job') {
    const job = await getJob(referenceId);
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    if (job.posted_by !== auth.profile.id) {
      return NextResponse.json({ error: 'You can only promote your own job' }, { status: 403 });
    }
    if (!job.is_active) {
      return NextResponse.json({ error: 'Reopen the job before promoting it' }, { status: 400 });
    }
    const p = PROMOTIONS.job;
    amount = p.amount;
    name = p.label;
    description = `${p.days} days at the top of Jobs for "${job.title}"`;
  } else if (productType === 'featured_event') {
    const event = await getEvent(referenceId);
    if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    if (event.created_by !== auth.profile.id) {
      return NextResponse.json({ error: 'You can only promote your own event' }, { status: 403 });
    }
    // Need at least a day of promotion to be worth paying for.
    if (new Date(event.start_date).getTime() - Date.now() < 86_400_000) {
      return NextResponse.json(
        { error: 'This event starts within a day, so it is too late to promote it' },
        { status: 400 }
      );
    }
    const p = PROMOTIONS.event;
    amount = p.amount;
    name = p.label;
    const until = promotionEnd({ days: p.days, currentUntil: event.featured_until, capAt: event.start_date });
    const untilText = until.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    description = `Top of Events for "${event.title}" until ${untilText} (ends when the event starts)`;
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
