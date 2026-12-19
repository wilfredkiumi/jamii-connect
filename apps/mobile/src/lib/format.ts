import { format, formatDistanceToNowStrict, isToday, isTomorrow } from 'date-fns';
import { enGB } from 'date-fns/locale';

export const ago = (iso: string) => `${formatDistanceToNowStrict(new Date(iso), { locale: enGB })} ago`;

export function eventWhen(iso: string) {
  const date = new Date(iso);
  const time = format(date, 'HH:mm', { locale: enGB });
  if (isToday(date)) return `Today, ${time}`;
  if (isTomorrow(date)) return `Tomorrow, ${time}`;
  return format(date, 'EEE d MMM, HH:mm', { locale: enGB });
}

const SYMBOLS: Record<string, string> = { GBP: '£', USD: '$', EUR: '€', KES: 'KSh ', NGN: '₦', GHS: 'GH₵', ZAR: 'R' };
export const money = (amount: number, currency: string) =>
  `${SYMBOLS[currency] ?? `${currency} `}${amount.toLocaleString('en-GB', { maximumFractionDigits: 0 })}`;

export const place = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(', ');

export const isPromoted = (featuredUntil: string | null) => Boolean(featuredUntil && new Date(featuredUntil) > new Date());

/** "full-time" → "Full-time", "on-site" → "On-site". */
export const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/** "£32,000 to £40,000", "From £32,000", "Up to £40,000", or null when no salary is given. */
export function salaryRange(min: number | null, max: number | null, currency: string): string | null {
  if (min && max) return `${money(min, currency)} to ${money(max, currency)}`;
  if (min) return `From ${money(min, currency)}`;
  if (max) return `Up to ${money(max, currency)}`;
  return null;
}

const PRICING: Record<string, string> = {
  custom: 'Ask for a quote',
  fixed: 'Fixed price',
  hourly: 'Per hour',
  project: 'Per project',
  consultation: 'Consultation',
};

/** "Per hour · £40", or "Ask for a quote". */
export function pricing(type: string, amount: number | null, currency: string): string {
  const name = PRICING[type] ?? label(type);
  return amount && type !== 'custom' ? `${name} · ${money(amount, currency)}` : name;
}
