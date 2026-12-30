export const dynamic = 'force-dynamic';

import { refreshShopPages } from '@/lib/shop-pages';
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getStripe, getStripeWebhookSecret } from '@/lib/stripe/server';
import { PROMOTIONS, PRODUCT_KIND } from '@/lib/promotions';
import {
  getPaymentBySession,
  markPaymentPaid,
  activatePromotion,
  createEventTicket,
  setStripeCustomerId,
  setPaymentStatus,
  getPaymentByIntent,
  applyRefund,
} from '@/lib/db/payments';

/**
 * Stripe webhook. Verifies the signature, then fulfills the purchase:
 *   - event_ticket: creates an event_tickets row and bumps attendee count
 *   - featured_service / featured_job / featured_event: features the listing
 *     for the days in @/lib/promotions (events stop at their start time)
 *
 *   - charge.refunded (full refund): marks the payment refunded, marks tickets
 *     refunded and frees their places, or ends the featured placement
 *
 * Idempotent: if the session was already processed (status = 'paid'), the
 * handler returns 200 without re-applying the side effects.
 */
export async function POST(request: NextRequest) {
  const stripe = getStripe();
  const signature = request.headers.get('stripe-signature');
  if (!signature) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
  }

  const payload = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, getStripeWebhookSecret());
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid signature';
    return NextResponse.json({ error: `Webhook signature verification failed: ${message}` }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const existing = await getPaymentBySession(session.id);
    if (!existing) {
      // Unknown session — likely created outside this app. Acknowledge so Stripe
      // doesn't retry, but do nothing.
      return NextResponse.json({ received: true, ignored: 'unknown_session' });
    }
    if (existing.status === 'paid') {
      return NextResponse.json({ received: true, duplicate: true });
    }

    const customerId = typeof session.customer === 'string' ? session.customer : null;
    const paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : null;

    if (customerId && existing.profile_id) {
      await setStripeCustomerId(existing.profile_id, customerId);
    }

    const paid = await markPaymentPaid(session.id, paymentIntentId, customerId);
    if (!paid) {
      return NextResponse.json({ error: 'Payment row not found after update' }, { status: 500 });
    }

    const quantity = Number(session.metadata?.quantity ?? 1);

    if (paid.product_type === 'event_ticket' && paid.profile_id) {
      await createEventTicket({
        event_id: paid.reference_id,
        profile_id: paid.profile_id,
        payment_id: paid.id,
        quantity,
        amount_paid: paid.amount,
        currency: paid.currency,
      });
    } else if (paid.product_type in PRODUCT_KIND) {
      const kind = PRODUCT_KIND[paid.product_type as keyof typeof PRODUCT_KIND];
      await activatePromotion(kind, paid.reference_id, PROMOTIONS[kind].days);
      if (kind === 'service') refreshShopPages();
    }
  } else if (event.type === 'charge.refunded') {
    // Only full refunds undo the purchase. Partial refunds (e.g. a goodwill
    // discount) leave the ticket or placement in place.
    const charge = event.data.object as Stripe.Charge;
    const intentId = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id;
    if (intentId && charge.refunded) {
      const payment = await getPaymentByIntent(intentId);
      if (payment) await applyRefund(payment);
      refreshShopPages();
    }
  } else if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const existing = await getPaymentBySession(session.id);
    if (existing && existing.status === 'pending') {
      await setPaymentStatus(session.id, 'failed');
    }
  }

  return NextResponse.json({ received: true });
}
