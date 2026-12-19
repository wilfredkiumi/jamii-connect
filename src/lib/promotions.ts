/**
 * Paid promotion ("Featured") products for member listings. Safe to import from
 * client and server code: prices here are what the UI shows and what Checkout
 * charges, so they cannot drift apart.
 */

export type ListingKind = 'job' | 'event' | 'service';
export type PromotionProduct = 'featured_job' | 'featured_event' | 'featured_service';

export interface Promotion {
  product: PromotionProduct;
  /** Price in pence. */
  amount: number;
  currency: 'gbp';
  days: number;
  label: string;
}

export const PROMOTIONS: Record<ListingKind, Promotion> = {
  job: { product: 'featured_job', amount: 2500, currency: 'gbp', days: 30, label: 'Featured job' },
  event: { product: 'featured_event', amount: 1500, currency: 'gbp', days: 14, label: 'Featured event' },
  service: { product: 'featured_service', amount: 1500, currency: 'gbp', days: 7, label: 'Featured service' },
};

export const PRODUCT_KIND: Record<PromotionProduct, ListingKind> = {
  featured_job: 'job',
  featured_event: 'event',
  featured_service: 'service',
};

export function formatPrice(pence: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(pence / 100);
}

/** "£15 for 14 days" */
export function promotionSummary(kind: ListingKind): string {
  const p = PROMOTIONS[kind];
  return `${formatPrice(p.amount).replace(/\.00$/, '')} for ${p.days} days`;
}

/** True while a featured_until timestamp is in the future. */
export function isFeaturedNow(featuredUntil: string | null | undefined, now = new Date()): boolean {
  return Boolean(featuredUntil) && new Date(featuredUntil as string) > now;
}

/**
 * When a newly bought promotion ends. Buying again while featured extends from
 * the current end, not from now. Event promotion stops when the event starts.
 */
export function promotionEnd(input: {
  days: number;
  currentUntil?: string | Date | null;
  capAt?: string | Date | null;
  now?: Date;
}): Date {
  const now = input.now ?? new Date();
  const current = input.currentUntil ? new Date(input.currentUntil) : null;
  const from = current && current > now ? current : now;
  const end = new Date(from.getTime() + input.days * 86_400_000);
  if (input.capAt) {
    const cap = new Date(input.capAt);
    if (cap < end) return cap;
  }
  return end;
}
