import type { Event, Job, Service } from '@/types/database';

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);

const present = (facts: (string | null | undefined | false)[]) => facts.filter((f): f is string => Boolean(f));

/** The server can't know the reader's time zone, so the zone is always named. */
export function eventDate(date: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London', timeZoneName: 'short',
  }).format(new Date(date));
}

export function eventFacts(e: Event): string[] {
  return present([
    eventDate(e.start_date),
    e.location,
    e.country,
    e.is_virtual && 'Online',
    e.event_type,
    e.is_free ? 'Free' : e.price ? money(e.price, e.currency) : 'Price TBA',
  ]);
}

export function jobFacts(j: Job): string[] {
  const { salary_min: min, salary_max: max, currency } = j;
  return present([
    j.company,
    j.location,
    j.country,
    j.job_type,
    j.work_type,
    min && max
      ? `${money(min, currency)} - ${money(max, currency)}`
      : min ? `From ${money(min, currency)}` : max ? `Up to ${money(max, currency)}` : null,
    j.visa_sponsorship && 'Employer says they can sponsor a visa',
  ]);
}

export function serviceFacts(s: Service): string[] {
  return present([s.category, s.location, s.country]);
}

/** One line for search results and lists. */
export function shorten(text: string, max = 155): string {
  const line = text.replace(/\s+/g, ' ').trim();
  return line.length <= max ? line : `${line.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

export function isJobOpen(job: Job): boolean {
  return job.is_active && (!job.expires_at || new Date(job.expires_at) > new Date());
}
