import Stripe from 'stripe';

/**
 * Server-side Stripe client. The secret key is read from env on each call so
 * `.env.local` changes are picked up without a restart during local dev.
 *
 * In test mode the Stripe CLI exposes `sk_test_...` in the config; for prod,
 * set STRIPE_SECRET_KEY in the deployment environment.
 */
export function getStripe(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error(
      'STRIPE_SECRET_KEY is not set. Add it to .env.local (test key from `stripe config`) ' +
        'or to the deployment environment for production.'
    );
  }
  return new Stripe(secretKey, {
    typescript: true,
  });
}

/** Webhook signing secret from `stripe listen` (local) or the Stripe dashboard (prod). */
export function getStripeWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error(
      'STRIPE_WEBHOOK_SECRET is not set. Run `stripe listen --forward-to localhost:3000/api/stripe/webhook` and copy the signing secret.'
    );
  }
  return secret;
}

/** Featured-service promotion price (7-day placement). In pence. */
export const FEATURED_SERVICE_PRICE = 1500; // £15.00
export const FEATURED_SERVICE_DURATION_DAYS = 7;

/** Featured-job promotion price (30-day placement). In pence. */
export const FEATURED_JOB_PRICE = 2500; // £25.00
export const FEATURED_JOB_DURATION_DAYS = 30;

/** Platform fee taken from paid event tickets, in percent. */
export const PLATFORM_FEE_PERCENT = 5;
