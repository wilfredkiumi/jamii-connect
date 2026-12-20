/**
 * Canonical application data model.
 *
 * These mirror the Postgres tables in `database/schema.sql` exactly — snake_case
 * column names, nullable columns typed as `| null`. This file is the single
 * source of truth, shared by the website and the mobile app: `src/lib/db/*` imports these for its query return types, and
 * UI components import them for props. It deliberately contains no runtime
 * imports, so client components can use it without pulling in the `pg` driver.
 */

export type JobType = 'full-time' | 'part-time' | 'contract' | 'freelance' | 'internship';
export type WorkType = 'remote' | 'hybrid' | 'on-site';
export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'executive';
export type EventType = 'conference' | 'workshop' | 'networking' | 'cultural' | 'business' | 'social';
export type ConnectionStatus = 'pending' | 'accepted' | 'declined';
export type ApplicationStatus = 'pending' | 'reviewed' | 'accepted' | 'rejected';
export type AttendanceStatus = 'attending' | 'maybe' | 'not_attending';
export type AccountType = 'individual' | 'business';
export type JobTier = 'standard' | 'featured';
export type PaymentProductType = 'event_ticket' | 'featured_service' | 'featured_job' | 'featured_event';
/** Optional. NULL means the member hasn't shared it. */
export type Gender = 'woman' | 'man' | 'non_binary' | 'self_described';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface Profile {
  id: string;
  cognito_sub: string;
  email: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  country: string | null;
  heritage_countries: string[];
  gender: Gender | null;
  /** Free text, only when gender is self_described. */
  gender_description: string | null;
  profession: string | null;
  company: string | null;
  education: string | null;
  skills: string[];
  languages: string[];
  interests: string[];
  looking_for: string[];
  whatsapp_number: string | null;
  linkedin_url: string | null;
  twitter_url: string | null;
  website_url: string | null;
  is_mentor: boolean;
  is_seeking_mentorship: boolean;
  is_verified: boolean;
  is_public_profile: boolean;
  account_type: AccountType;
  stripe_customer_id: string | null;
  terms_accepted_at: string | null;
  terms_version: string | null;
  is_admin: boolean;
  /** E.164, own profile only. Set once verified by SMS. */
  phone_number?: string | null;
  phone_verified_at?: string | null;
  /** When another member first vouched for them. */
  vouched_at?: string | null;
  vouched_by?: string | null;
  /** Set by an admin, or for members who joined before the trust rules. */
  trusted_at?: string | null;
  /** ISO country of the IP they signed up from. */
  signup_country?: string | null;
  /** Signed up from a home country (IP or phone), so only a vouch unlocks them. */
  needs_vouch?: boolean;
  created_at: string;
  updated_at: string;
}

/** Own-profile view: the row plus engagement counts computed per request. */
export interface ProfileWithStats extends Profile {
  connection_count: number;
  posts_count: number;
  events_attended: number;
}

/** A member's own photo. `post_id` is null for photos added to their gallery. */
export interface Photo {
  id: string;
  url: string;
  post_id: string | null;
}

export interface Post {
  id: string;
  user_id: string;
  content: string;
  image_url: string | null;
  tags: string[];
  likes_count: number;
  comments_count: number;
  shares_count: number;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

/** Another member's profile page. `connection` is null when neither has asked to connect. */
export interface MemberProfile {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  country: string | null;
  heritage_countries: string[];
  gender: Gender | null;
  /** Free text, only when gender is self_described. */
  gender_description: string | null;
  profession: string | null;
  company: string | null;
  skills: string[];
  languages: string[];
  interests: string[];
  is_mentor: boolean;
  is_seeking_mentorship: boolean;
  is_verified: boolean;
  is_public_profile: boolean;
  linkedin_url: string | null;
  website_url: string | null;
  /** 'business' for approved business accounts. */
  account_type?: AccountType;
  created_at: string;
  connection: { id: string; status: ConnectionStatus; sent_by_me: boolean } | null;
  photos: Photo[];
}

/** Minimal profile projection embedded in feed rows. */
export interface AuthorSummary {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  location: string | null;
  country: string | null;
  profession: string | null;
  company: string | null;
  bio: string | null;
  heritage_countries: string[];
  is_verified: boolean;
  /** 'business' only for approved business accounts, shown with a Business label. */
  account_type?: AccountType;
}

export interface PostWithAuthor extends Post {
  author: AuthorSummary;
  photos: Photo[];
  /**
   * Viewer-relative state, computed per request against the signed-in user.
   * Null/false for anonymous readers rather than absent, so the UI never has
   * to distinguish "not loaded" from "not liked".
   */
  is_liked: boolean;
}

export interface EventWithOrganizer extends Event {
  organizer: AuthorSummary;
  is_attending: boolean;
}

export interface Job {
  id: string;
  posted_by: string;
  title: string;
  company: string;
  company_logo: string | null;
  location: string;
  country: string;
  job_type: JobType;
  work_type: WorkType;
  salary_min: number | null;
  salary_max: number | null;
  currency: string;
  description: string;
  requirements: string[];
  benefits: string[];
  skills: string[];
  experience_level: ExperienceLevel;
  company_size: string | null;
  industry: string | null;
  application_url: string | null;
  application_email: string | null;
  is_diaspora_friendly: boolean;
  visa_sponsorship: boolean;
  is_active: boolean;
  tier: JobTier;
  featured_until: string | null;
  views_count: number;
  applications_count: number;
  /** Job listings are surfaced in the UI as "posted <created_at>". */
  created_at: string;
  updated_at: string;
  expires_at: string | null;
}

export interface JobWithPoster extends Job {
  poster: AuthorSummary;
}

export interface Event {
  id: string;
  created_by: string;
  title: string;
  description: string;
  image_url: string | null;
  start_date: string;
  end_date: string | null;
  location: string | null;
  country: string | null;
  is_virtual: boolean;
  event_type: EventType;
  price: number | null;
  currency: string;
  max_attendees: number | null;
  current_attendees: number;
  is_free: boolean;
  registration_url: string | null;
  tags: string[];
  /** Paid promotion end; null or past means not featured. */
  featured_until: string | null;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  provider_id: string;
  service_name: string;
  category: string;
  country: string | null;
  description: string;
  contact_phone: string | null;
  contact_email: string | null;
  website: string | null;
  location: string | null;
  service_area: string[];
  pricing_type: string;
  pricing_amount: number | null;
  pricing_currency: string;
  is_verified: boolean;
  rating: number;
  review_count: number;
  is_featured: boolean;
  featured_until: string | null;
  /** False when the provider has paused the listing. */
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ServiceWithProvider extends Service {
  provider: AuthorSummary;
}

export interface Connection {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: ConnectionStatus;
  message: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * A connection row plus the *other* party's profile — whichever of
 * requester/addressee is not the viewer.
 */
export interface ConnectionWithProfile extends Connection {
  profile: AuthorSummary;
}

/** Stripe Checkout session record for paid event tickets and featured listings. */
export interface Payment {
  id: string;
  stripe_checkout_session_id: string;
  stripe_payment_intent_id: string | null;
  stripe_customer_id: string | null;
  /** Null once the paying member has deleted their account (record kept for accounting). */
  profile_id: string | null;
  product_type: PaymentProductType;
  reference_id: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  created_at: string;
  paid_at: string | null;
  refunded_at: string | null;
}

/** Paid ticket for an event, created after a Checkout Session is paid. */
export interface EventTicket {
  id: string;
  event_id: string;
  profile_id: string;
  payment_id: string | null;
  quantity: number;
  amount_paid: number;
  currency: string;
  status: 'valid' | 'refunded' | 'cancelled';
  created_at: string;
}

/** User-created forum topic, keyed by the static category/forum slugs. */
export interface ForumTopic {
  id: string;
  category_slug: string;
  forum_slug: string;
  author_id: string | null;
  title: string;
  slug: string;
  content: string;
  views_count: number;
  replies_count: number;
  created_at: string;
  updated_at: string;
}

/** Topic row with the author profile projected in. */
export interface ForumTopicWithAuthor extends ForumTopic {
  author: AuthorSummary | null;
}

/** A reply post inside a forum topic. */
export interface ForumPost {
  id: string;
  topic_id: string;
  author_id: string | null;
  content: string;
  upvotes: number;
  downvotes: number;
  created_at: string;
  updated_at: string;
}

export interface ForumPostWithAuthor extends ForumPost {
  author: AuthorSummary | null;
}
