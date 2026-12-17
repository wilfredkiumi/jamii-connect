/**
 * Launch feature switches. Safe to import from client and server code.
 *
 * Paid tickets are off for launch: ticket money would land in the platform's
 * Stripe account with no payout to organisers. Paid events instead link to the
 * organiser's own booking page. Turn on (NEXT_PUBLIC_PAID_TICKETS=true) only
 * after Stripe Connect payouts are built.
 */
export const PAID_TICKETS_ENABLED = process.env.NEXT_PUBLIC_PAID_TICKETS === 'true';
