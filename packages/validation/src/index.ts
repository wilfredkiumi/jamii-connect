import { z } from 'zod';
// Mirrors src/lib/features.ts. NEXT_PUBLIC_ vars are inlined at build time on
// the website; in the mobile app this is always false (paid tickets are off).
const PAID_TICKETS_ENABLED = process.env.NEXT_PUBLIC_PAID_TICKETS === 'true';

/**
 * Request-body schemas for every create/update route. Each one lists the
 * columns a member may set; anything else in the body (tier, is_featured,
 * is_verified, counters, owner ids) is stripped before it reaches the database.
 */

/** Optional text: trims, and turns '' into null so empty form fields are not stored. */
const optionalText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().trim().max(max).nullable().optional()
  );

const optionalUrl = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
  z
    .string()
    .trim()
    .url()
    .max(2048)
    .refine((u) => /^https?:\/\//i.test(u), 'Must be an http(s) link')
    .nullable()
    .optional()
);

const optionalEmail = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
  z.string().trim().email().max(254).nullable().optional()
);

const optionalNumber = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().finite().min(min).max(max).nullable().optional()
  );

const optionalDate = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
  z.string().datetime({ offset: true }).or(z.string().date()).nullable().optional()
);

const tagList = (maxItems: number, maxLen = 50) =>
  z.preprocess(
    (v) => (v === null || v === undefined ? [] : v),
    z.array(z.string().trim().min(1).max(maxLen)).max(maxItems)
  );

const currency = z
  .string()
  .trim()
  .length(3)
  .transform((c) => c.toUpperCase())
  .default('GBP');

export const postCreateSchema = z.object({
  content: z.string().trim().min(1, 'Post cannot be empty').max(5000),
  tags: tagList(10),
});

/** A post with photos may have no text. */
export const photoPostCreateSchema = postCreateSchema.extend({
  content: z.string().trim().max(5000),
});

export const postUpdateSchema = postCreateSchema.partial();

const jobFields = z.object({
    title: z.string().trim().min(2).max(200),
    company: z.string().trim().min(1).max(200),
    company_logo: optionalUrl,
    location: z.string().trim().min(1).max(200),
    country: z.string().trim().min(1).max(100),
    job_type: z.enum(['full-time', 'part-time', 'contract', 'freelance', 'internship']),
    work_type: z.enum(['remote', 'hybrid', 'on-site']),
    salary_min: optionalNumber(0, 10_000_000),
    salary_max: optionalNumber(0, 10_000_000),
    currency,
    description: z.string().trim().min(20, 'Description must be at least 20 characters').max(20000),
    requirements: tagList(30, 500),
    benefits: tagList(30, 500),
    skills: tagList(30),
    experience_level: z.enum(['entry', 'mid', 'senior', 'executive']),
    company_size: optionalText(50),
    industry: optionalText(100),
    application_url: optionalUrl,
    application_email: optionalEmail,
    is_diaspora_friendly: z.boolean().default(false),
    visa_sponsorship: z.boolean().default(false),
    expires_at: optionalDate,
  });

export const jobCreateSchema = jobFields
  .refine((j) => j.application_url || j.application_email, {
    message: 'Add an application link or email so candidates can apply',
    path: ['application_url'],
  })
  .refine((j) => j.salary_min == null || j.salary_max == null || j.salary_min <= j.salary_max, {
    message: 'Minimum salary cannot be above maximum salary',
    path: ['salary_min'],
  });

const eventFields = z.object({
    title: z.string().trim().min(2).max(200),
    description: z.string().trim().min(10).max(20000),
    image_url: optionalUrl,
    start_date: z.string().datetime({ offset: true }),
    end_date: optionalDate,
    location: optionalText(300),
    country: optionalText(100),
    is_virtual: z.boolean().default(false),
    event_type: z.enum(['conference', 'workshop', 'networking', 'cultural', 'business', 'social']),
    price: optionalNumber(0, 10_000),
    currency,
    max_attendees: optionalNumber(1, 100_000),
    is_free: z.boolean().default(true),
    registration_url: optionalUrl,
    tags: tagList(10),
  });

export const eventCreateSchema = eventFields
  .refine((e) => !e.end_date || new Date(e.end_date) >= new Date(e.start_date), {
    message: 'End date must be after the start date',
    path: ['end_date'],
  })
  .refine((e) => e.is_free || (e.price != null && e.price > 0), {
    message: 'Paid events need a ticket price',
    path: ['price'],
  })
  .refine((e) => PAID_TICKETS_ENABLED || e.is_free || Boolean(e.registration_url), {
    message: 'Paid events need a booking link where people can buy tickets',
    path: ['registration_url'],
  });

export const serviceCreateSchema = z.object({
  service_name: z.string().trim().min(2).max(200),
  category: z.string().trim().min(1).max(100),
  country: optionalText(100),
  description: z.string().trim().min(10).max(10000),
  contact_phone: optionalText(30),
  contact_email: optionalEmail,
  website: optionalUrl,
  location: optionalText(200),
  service_area: tagList(30, 100),
  pricing_type: z.enum(['fixed', 'hourly', 'project', 'consultation', 'custom']).default('custom'),
  pricing_amount: optionalNumber(0, 1_000_000),
  pricing_currency: currency,
});

export const profileUpdateSchema = z
  .object({
    username: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_]{3,30}$/, 'Usernames are 3-30 letters, numbers or underscores')
      .nullable(),
    full_name: optionalText(120),
    bio: optionalText(1000),
    location: optionalText(120),
    country: optionalText(100),
    heritage_countries: tagList(10, 100),
    gender: z.enum(['woman', 'man', 'non_binary', 'self_described']).nullable(),
    gender_description: optionalText(40),
    profession: optionalText(120),
    company: optionalText(120),
    education: optionalText(200),
    skills: tagList(30),
    languages: tagList(15),
    interests: tagList(20),
    looking_for: tagList(10),
    whatsapp_number: optionalText(30),
    linkedin_url: optionalUrl,
    twitter_url: optionalUrl,
    website_url: optionalUrl,
    is_mentor: z.boolean(),
    is_seeking_mentorship: z.boolean(),
    is_public_profile: z.boolean(),
  })
  .partial();

/**
 * Edit schemas allow any subset of the fields, with the create defaults removed:
 * otherwise a partial edit such as closing a job would quietly reset fields it
 * never sent (currency, visa sponsorship, is_free and so on) to their defaults.
 */
function editable<T extends z.ZodRawShape>(fields: z.ZodObject<T>) {
  const shape = Object.fromEntries(
    Object.entries(fields.shape).map(([key, field]) => [
      key,
      field instanceof z.ZodDefault ? field.unwrap() : field,
    ])
  );
  return z.object(shape).partial();
}

/** Edits: any subset of the create fields. Jobs can be closed and services paused (is_active). */
export const jobUpdateSchema = editable(jobFields.extend({ is_active: z.boolean() }));
export const eventUpdateSchema = editable(eventFields);
export const serviceUpdateSchema = editable(serviceCreateSchema.extend({ is_active: z.boolean() }));

export const forumTopicCreateSchema = z.object({
  category_slug: z.string().trim().min(1).max(100),
  forum_slug: z.string().trim().min(1).max(100),
  title: z.string().trim().min(3).max(200),
  content: z.string().trim().min(1).max(10000),
});

export const forumReplyCreateSchema = z.object({
  content: z.string().trim().min(1, 'content is required').max(10000),
});

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(254),
  subject: optionalText(200),
  message: z.string().trim().min(5).max(5000),
});

export const shopClaimSchema = z.object({
  role: z.enum(['owner', 'manager', 'staff']),
  contact_phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^\+?[\d\s()-]{9,}$/, 'Enter a full phone number'),
  proof: z.string().trim().min(10).max(1000),
  description: z.string().trim().min(30).max(2000),
});

export const reportSchema = z.object({
  content_type: z.enum(['post', 'job', 'event', 'service', 'forum_topic', 'forum_post', 'profile', 'photo']),
  content_id: z.string().uuid(),
  reason: z.enum(['spam', 'scam', 'harassment', 'hate', 'illegal', 'misleading', 'other']),
  details: optionalText(2000),
});

/** First validation error as one readable sentence for the UI's toast. */
export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return 'Invalid request';
  const field = issue.path.join('.');
  return field ? `${field.replace(/_/g, ' ')}: ${issue.message}` : issue.message;
}

/** Parses a JSON request body against a schema. */
export async function parseBody<T extends z.ZodTypeAny>(
  request: Request,
  schema: T
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; error: string }> {
  const raw = await request.json().catch(() => undefined);
  if (raw === undefined) return { ok: false, error: 'Request body must be JSON' };
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  return { ok: true, data: parsed.data };
}

/**
 * Countries offered in the listing forms (website and app): diaspora home
 * countries in Africa and the Caribbean, then the places members live now.
 * Free text is still accepted by the API, so a missing country never blocks a post.
 */
export const LISTING_COUNTRIES = [
  // Where members live now
  'United Kingdom', 'Ireland', 'United States', 'Canada', 'Australia', 'Germany', 'France',
  'Netherlands', 'Belgium', 'Sweden', 'United Arab Emirates',
  // Africa
  'Nigeria', 'Ghana', 'Kenya', 'Uganda', 'Tanzania', 'Rwanda', 'Burundi', 'South Sudan',
  'Ethiopia', 'Eritrea', 'Somalia', 'Sudan', 'South Africa', 'Zimbabwe', 'Zambia', 'Malawi',
  'Botswana', 'Namibia', 'Mozambique', 'Angola', 'DR Congo', 'Congo', 'Cameroon',
  'Sierra Leone', 'Liberia', 'Gambia', 'Senegal', "Côte d'Ivoire", 'Mali', 'Togo', 'Benin',
  'Egypt', 'Morocco', 'Algeria', 'Tunisia', 'Libya', 'Mauritius',
  // Caribbean
  'Jamaica', 'Trinidad and Tobago', 'Barbados', 'Guyana', 'Haiti', 'Dominican Republic',
  'Grenada', 'Saint Lucia', 'St Vincent and the Grenadines', 'Antigua and Barbuda',
  'St Kitts and Nevis', 'Dominica', 'Bahamas', 'Belize', 'Suriname', 'Bermuda',
] as const;

/** "Where do you live?" choices: diaspora hubs first, then the rest. */
export const RESIDENCE_COUNTRIES: readonly string[] = LISTING_COUNTRIES;

/** "Where are you from?" choices: African and Caribbean countries first, then the diaspora hubs. */
export const ORIGIN_COUNTRIES: readonly string[] = (() => {
  const firstHome = LISTING_COUNTRIES.indexOf('Nigeria');
  return [...LISTING_COUNTRIES.slice(firstHome), ...LISTING_COUNTRIES.slice(0, firstHome)];
})();

/** ISO 3166 codes for the countries above (plus older spellings), used to draw flags. */
const COUNTRY_CODES: Record<string, string> = {
  'United Kingdom': 'GB', Ireland: 'IE', 'United States': 'US', Canada: 'CA', Australia: 'AU',
  Germany: 'DE', France: 'FR', Netherlands: 'NL', Belgium: 'BE', Sweden: 'SE', 'United Arab Emirates': 'AE',
  Nigeria: 'NG', Ghana: 'GH', Kenya: 'KE', Uganda: 'UG', Tanzania: 'TZ', Rwanda: 'RW', Burundi: 'BI',
  'South Sudan': 'SS', Ethiopia: 'ET', Eritrea: 'ER', Somalia: 'SO', Sudan: 'SD', 'South Africa': 'ZA',
  Zimbabwe: 'ZW', Zambia: 'ZM', Malawi: 'MW', Botswana: 'BW', Namibia: 'NA', Mozambique: 'MZ',
  Angola: 'AO', 'DR Congo': 'CD', Congo: 'CG', Cameroon: 'CM', 'Sierra Leone': 'SL', Liberia: 'LR',
  Gambia: 'GM', Senegal: 'SN', "Côte d'Ivoire": 'CI', Mali: 'ML', Togo: 'TG', Benin: 'BJ', Egypt: 'EG',
  Morocco: 'MA', Algeria: 'DZ', Tunisia: 'TN', Libya: 'LY', Mauritius: 'MU', Jamaica: 'JM',
  'Trinidad and Tobago': 'TT', 'Trinidad & Tobago': 'TT', Barbados: 'BB', Guyana: 'GY', Haiti: 'HT',
  'Dominican Republic': 'DO', Grenada: 'GD', 'Saint Lucia': 'LC', 'St Vincent and the Grenadines': 'VC',
  'Antigua and Barbuda': 'AG', 'St Kitts and Nevis': 'KN', Dominica: 'DM', Bahamas: 'BS', Belize: 'BZ',
  Suriname: 'SR', Bermuda: 'BM', UK: 'GB', USA: 'US',
};

/** The ISO 3166 code for a country name we list, or null. */
export function getCountryCode(country: string | null | undefined): string | null {
  return (country && COUNTRY_CODES[country.trim()]) || null;
}

/** The flag emoji for a country name, or a globe when we don't know it. */
export function getCountryFlag(country: string): string {
  const code = COUNTRY_CODES[country.trim()];
  if (!code) return '🌍';
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** Gender choices on the profile (optional). */
export const GENDER_OPTIONS: { value: 'woman' | 'man' | 'non_binary' | 'self_described'; label: string }[] = [
  { value: 'woman', label: 'Woman' },
  { value: 'man', label: 'Man' },
  { value: 'non_binary', label: 'Non-binary' },
  { value: 'self_described', label: 'I’ll describe it' },
];

/** What other members see, or null when the member hasn't shared it. */
export function genderLabel(gender: string | null | undefined, description?: string | null): string | null {
  if (!gender) return null;
  if (gender === 'self_described') return description?.trim() || null;
  return GENDER_OPTIONS.find((o) => o.value === gender)?.label ?? null;
}

const EURO_COUNTRIES = ['IE', 'DE', 'FR', 'NL', 'BE'];

/** The currency to suggest once a listing's country is picked, or null to leave it as it is. */
export function currencyForCountry(country: string | null | undefined): 'GBP' | 'USD' | 'EUR' | 'CAD' | 'AUD' | null {
  const code = getCountryCode(country);
  if (code === 'GB') return 'GBP';
  if (code === 'US') return 'USD';
  if (code === 'CA') return 'CAD';
  if (code === 'AU') return 'AUD';
  return code && EURO_COUNTRIES.includes(code) ? 'EUR' : null;
}

/** An optional field from a plain form, where empty means not given. */
const blankable = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || undefined);

/** A shop's public details, as a member suggests them or an admin corrects them. */
export const shopDetailsSchema = z.object({
  name: z.string().trim().min(2, 'Enter the shop’s name').max(120),
  street: z.string().trim().min(3, 'Enter the street address').max(160),
  town: z.string().trim().min(2, 'Enter the town or city').max(80),
  postcode: z.string().trim().min(3, 'Enter the postcode').max(12).transform((v) => v.toUpperCase().replace(/\s+/g, ' ')),
  country: z.enum(LISTING_COUNTRIES),
  phone: blankable(30).refine((v) => !v || /^\+?[\d\s()-]{9,}$/.test(v), 'Enter a full phone number'),
  website: blankable(300)
    .transform((v) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v))
    .refine((v) => !v || (/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v) && URL.canParse(v)), 'Enter a full web address'),
  is_butcher: z.boolean().default(false),
});

export const shopSuggestionSchema = shopDetailsSchema.extend({ note: blankable(500) });
