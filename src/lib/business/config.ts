/** Topics businesses advertise under, and members opt in to. */
export const MARKETING_TOPICS = [
  { id: 'banking', label: 'Banking, savings and money transfer' },
  { id: 'property', label: 'Property and land back home' },
  { id: 'travel', label: 'Flights and travel' },
  { id: 'insurance', label: 'Insurance and pensions' },
  { id: 'education', label: 'Education and courses' },
  { id: 'food', label: 'Food, shops and restaurants' },
  { id: 'legal', label: 'Immigration and legal services' },
  { id: 'events', label: 'Events and entertainment' },
  { id: 'other', label: 'Other products and services' },
] as const;

export type MarketingTopic = (typeof MARKETING_TOPICS)[number]['id'];

export const TOPIC_IDS = MARKETING_TOPICS.map((t) => t.id) as [MarketingTopic, ...MarketingTopic[]];

export function topicLabel(id: string): string {
  return MARKETING_TOPICS.find((t) => t.id === id)?.label ?? id;
}

/** Free and personal mail providers: never accepted as a business email. */
const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'ymail.com', 'hotmail.com', 'hotmail.co.uk',
  'outlook.com', 'live.com', 'live.co.uk', 'msn.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com',
  'proton.me', 'protonmail.com', 'gmx.com', 'gmx.co.uk', 'mail.com', 'zoho.com', 'yandex.com', 'qq.com',
  'btinternet.com', 'sky.com', 'virginmedia.com', 'talktalk.net', 'tutanota.com', 'fastmail.com', 'hey.com',
]);

export function isFreeEmailDomain(domain: string): boolean {
  return FREE_EMAIL_DOMAINS.has(domain.toLowerCase());
}

/** "https://www.EquityBank.co.ke/diaspora" -> "equitybank.co.ke", or null if it isn't a usable website. */
export function domainFromWebsite(website: string): string | null {
  try {
    const url = new URL(/^https?:\/\//i.test(website.trim()) ? website.trim() : `https://${website.trim()}`);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (!host.includes('.') || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host === 'localhost') return null;
    return host;
  } catch {
    return null;
  }
}

export function emailDomain(email: string): string {
  return email.trim().toLowerCase().split('@')[1] ?? '';
}

/**
 * The work email must be on the company's own domain: the website's domain
 * or a subdomain of it, and never a free mail provider.
 */
export function checkWorkEmail(email: string, website: string): { ok: true; domain: string } | { ok: false; reason: 'bad_website' | 'free_email' | 'domain_mismatch' } {
  const domain = domainFromWebsite(website);
  if (!domain) return { ok: false, reason: 'bad_website' };
  const mailDomain = emailDomain(email);
  if (!mailDomain || isFreeEmailDomain(mailDomain) || isFreeEmailDomain(domain)) return { ok: false, reason: 'free_email' };
  if (mailDomain !== domain && !mailDomain.endsWith(`.${domain}`)) return { ok: false, reason: 'domain_mismatch' };
  return { ok: true, domain };
}
