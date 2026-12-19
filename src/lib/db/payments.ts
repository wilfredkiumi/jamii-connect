import { query, queryOne } from './index';
import type { Payment, PaymentProductType, PaymentStatus } from '@/types/database';
import type { ListingKind } from '@/lib/promotions';

export type { Payment };

/**
 * Inserts a pending payment row linked to a Stripe Checkout Session. The row
 * is updated to `paid` by the webhook handler when checkout completes.
 */
export async function createPayment(input: {
  stripe_checkout_session_id: string;
  profile_id: string;
  product_type: PaymentProductType;
  reference_id: string;
  amount: number;
  currency: string;
}): Promise<Payment> {
  return queryOne<Payment>(
    `INSERT INTO payments (
      stripe_checkout_session_id, profile_id, product_type,
      reference_id, amount, currency, status
    ) VALUES ($1,$2,$3,$4,$5,$6,'pending')
    RETURNING *`,
    [
      input.stripe_checkout_session_id,
      input.profile_id,
      input.product_type,
      input.reference_id,
      input.amount,
      input.currency,
    ]
  ) as Promise<Payment>;
}

export async function getPaymentBySession(sessionId: string): Promise<Payment | null> {
  return queryOne<Payment>(
    'SELECT * FROM payments WHERE stripe_checkout_session_id = $1',
    [sessionId]
  );
}

export async function markPaymentPaid(
  sessionId: string,
  paymentIntentId: string | null,
  customerId: string | null
): Promise<Payment | null> {
  return queryOne<Payment>(
    `UPDATE payments
     SET status = 'paid', paid_at = NOW(),
         stripe_payment_intent_id = COALESCE($2, stripe_payment_intent_id),
         stripe_customer_id = COALESCE($3, stripe_customer_id)
     WHERE stripe_checkout_session_id = $1
     RETURNING *`,
    [sessionId, paymentIntentId, customerId]
  );
}

export async function setPaymentStatus(
  sessionId: string,
  status: PaymentStatus
): Promise<Payment | null> {
  return queryOne<Payment>(
    'UPDATE payments SET status = $2 WHERE stripe_checkout_session_id = $1 RETURNING *',
    [sessionId, status]
  );
}

/**
 * Apply a paid promotion. Buying again while a listing is still featured adds
 * the days to the current end date. Event promotion never runs past the start.
 */
export async function activatePromotion(
  kind: ListingKind,
  id: string,
  durationDays: number
): Promise<void> {
  const nextEnd = `GREATEST(COALESCE(featured_until, NOW()), NOW()) + make_interval(days => $1::int)`;
  if (kind === 'job') {
    await query(`UPDATE jobs SET tier = 'featured', featured_until = ${nextEnd} WHERE id = $2`, [
      durationDays,
      id,
    ]);
  } else if (kind === 'service') {
    await query(
      `UPDATE services SET is_featured = TRUE, featured_until = ${nextEnd} WHERE id = $2`,
      [durationDays, id]
    );
  } else {
    await query(
      `UPDATE events SET featured_until = LEAST(${nextEnd}, start_date) WHERE id = $2`,
      [durationDays, id]
    );
  }
}

/** Create a paid ticket row and bump the event's attendee count. */
export async function createEventTicket(input: {
  event_id: string;
  profile_id: string;
  payment_id: string;
  quantity: number;
  amount_paid: number;
  currency: string;
}): Promise<void> {
  await query(
    `INSERT INTO event_tickets (event_id, profile_id, payment_id, quantity, amount_paid, currency)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [
      input.event_id,
      input.profile_id,
      input.payment_id,
      input.quantity,
      input.amount_paid,
      input.currency,
    ]
  );

  await query(
    'UPDATE events SET current_attendees = current_attendees + $2 WHERE id = $1',
    [input.event_id, input.quantity]
  );
}

/** Store the Stripe customer id on the profile for reuse in future checkouts. */
export async function setStripeCustomerId(profileId: string, customerId: string): Promise<void> {
  await query('UPDATE profiles SET stripe_customer_id = $2 WHERE id = $1', [
    profileId,
    customerId,
  ]);
}

export async function getPaymentByIntent(paymentIntentId: string): Promise<Payment | null> {
  return queryOne<Payment>('SELECT * FROM payments WHERE stripe_payment_intent_id = $1', [
    paymentIntentId,
  ]);
}

/**
 * Apply a full refund: mark the payment refunded and undo what it bought.
 * Tickets are kept (marked refunded) so organisers can see who was refunded;
 * the attendee count drops by the refunded quantity. Featured placements end now
 * (including any days stacked on by a later purchase; refund those too if so).
 * Returns false if the payment was already refunded (webhook retries are no-ops).
 */
export async function applyRefund(payment: Payment): Promise<boolean> {
  const updated = await queryOne<Payment>(
    `UPDATE payments SET status = 'refunded', refunded_at = NOW()
     WHERE id = $1 AND status <> 'refunded' RETURNING *`,
    [payment.id]
  );
  if (!updated) return false;

  if (payment.product_type === 'event_ticket') {
    const tickets = await query<{ quantity: number }>(
      `UPDATE event_tickets SET status = 'refunded'
       WHERE payment_id = $1 AND status = 'valid' RETURNING quantity`,
      [payment.id]
    );
    const qty = tickets.reduce((n, t) => n + t.quantity, 0);
    if (qty > 0) {
      await query(
        'UPDATE events SET current_attendees = GREATEST(current_attendees - $2, 0) WHERE id = $1',
        [payment.reference_id, qty]
      );
    }
  } else if (payment.product_type === 'featured_service') {
    await query(
      'UPDATE services SET is_featured = FALSE, featured_until = NOW() WHERE id = $1',
      [payment.reference_id]
    );
  } else if (payment.product_type === 'featured_job') {
    await query(
      `UPDATE jobs SET tier = 'standard', featured_until = NULL WHERE id = $1`,
      [payment.reference_id]
    );
  } else if (payment.product_type === 'featured_event') {
    await query('UPDATE events SET featured_until = NULL WHERE id = $1', [payment.reference_id]);
  }
  return true;
}
