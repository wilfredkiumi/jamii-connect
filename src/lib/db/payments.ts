import { query, queryOne } from './index';
import type { Payment, PaymentProductType, PaymentStatus } from '@/types/database';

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

/** Promote a service to featured status for the paid duration. */
export async function activateFeaturedService(
  serviceId: string,
  durationDays: number
): Promise<void> {
  await query(
    `UPDATE services
     SET is_featured = TRUE,
         featured_until = NOW() + ($1 || ' days')::INTERVAL
     WHERE id = $2`,
    [String(durationDays), serviceId]
  );
}

/** Promote a job to featured status for the paid duration. */
export async function activateFeaturedJob(jobId: string, durationDays: number): Promise<void> {
  await query(
    `UPDATE jobs
     SET tier = 'featured',
         featured_until = NOW() + ($1 || ' days')::INTERVAL
     WHERE id = $2`,
    [String(durationDays), jobId]
  );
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
