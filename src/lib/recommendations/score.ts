/**
 * Rule-based scoring for recommendations. This is the fallback when AI is off
 * and the shortlist the AI re-ranks when it's on, so every reason here must be
 * a plain fact about the two records, never a guess.
 */

export interface Viewer {
  id: string;
  full_name: string | null;
  bio: string | null;
  country: string | null;
  location: string | null;
  heritage_countries: string[] | null;
  profession: string | null;
  company: string | null;
  skills: string[] | null;
  interests: string[] | null;
  looking_for: string[] | null;
  is_mentor: boolean;
  is_seeking_mentorship: boolean;
  created_at?: string;
}

export interface PersonCandidate {
  id: string;
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
  bio: string | null;
  country: string | null;
  location: string | null;
  heritage_countries: string[] | null;
  profession: string | null;
  company: string | null;
  skills: string[] | null;
  interests: string[] | null;
  is_mentor: boolean;
  is_seeking_mentorship: boolean;
  is_verified: boolean;
  mutual_count: number;
}

export interface EventCandidate {
  id: string;
  title: string;
  description: string;
  start_date: string;
  location: string | null;
  country: string | null;
  is_virtual: boolean;
  event_type: string;
  is_free: boolean;
  tags: string[] | null;
  image_url: string | null;
  current_attendees: number;
  friends_going: number;
}

export interface TopicCandidate {
  id: string;
  category_slug: string;
  forum_slug: string;
  slug: string;
  title: string;
  content: string;
  replies_count: number;
  views_count: number;
  created_at: string;
}

export interface JobCandidate {
  id: string;
  title: string;
  company: string;
  location: string;
  country: string;
  work_type: string;
  job_type: string;
  skills: string[] | null;
  industry: string | null;
  visa_sponsorship: boolean;
  is_diaspora_friendly: boolean;
  created_at: string;
}

export interface Scored<T> {
  item: T;
  score: number;
  reasons: string[];
}

const norm = (s: string | null | undefined) => (s ?? '').trim().toLowerCase();
const set = (arr: string[] | null | undefined) => new Set((arr ?? []).map(norm).filter(Boolean));

function overlap(a: string[] | null | undefined, b: string[] | null | undefined): string[] {
  const bs = set(b);
  return (a ?? []).filter((x) => bs.has(norm(x)));
}

/** "Manchester, United Kingdom" -> "manchester". */
export function city(location: string | null | undefined): string {
  return norm(location).split(',')[0].trim();
}

function listPhrase(items: string[], max = 2): string {
  const shown = items.slice(0, max);
  return shown.length === 2 ? `${shown[0]} and ${shown[1]}` : shown.join('');
}

export function scorePerson(v: Viewer, c: PersonCandidate): Scored<PersonCandidate> {
  let score = 0;
  const reasons: string[] = [];

  const sharedHeritage = overlap(c.heritage_countries, v.heritage_countries);
  const sameCountry = Boolean(v.country) && norm(v.country) === norm(c.country);
  const sameCity = Boolean(city(v.location)) && city(v.location) === city(c.location);

  if (sharedHeritage.length) {
    score += 4;
    reasons.push(`Also from ${listPhrase(sharedHeritage)}`);
  }
  if (sameCity) {
    score += 3;
    reasons.push(`Lives in ${c.location?.split(',')[0].trim()} too`);
  } else if (sameCountry) {
    score += 2;
    reasons.push(`Also lives in ${c.country}`);
  }

  if (v.profession && c.profession && norm(v.profession) === norm(c.profession)) {
    score += 2;
    reasons.push(`Also works as ${c.profession}`);
  }

  if (v.is_seeking_mentorship && c.is_mentor) {
    score += 3;
    reasons.push('Offers mentoring');
  } else if (v.is_mentor && c.is_seeking_mentorship) {
    score += 2;
    reasons.push('Looking for a mentor');
  }

  const sharedSkills = overlap(c.skills, v.skills);
  const sharedInterests = overlap(c.interests, v.interests);
  score += Math.min(sharedSkills.length + sharedInterests.length, 3);
  if (sharedInterests.length) reasons.push(`Into ${listPhrase(sharedInterests)}`);
  else if (sharedSkills.length) reasons.push(`Shares skills in ${listPhrase(sharedSkills)}`);

  if (c.mutual_count > 0) {
    score += Math.min(c.mutual_count, 3);
    reasons.push(c.mutual_count === 1 ? '1 mutual connection' : `${c.mutual_count} mutual connections`);
  }

  // Small nudges: a filled-in profile and a verified member are better intros.
  if (c.bio && c.avatar_url) score += 0.5;
  if (c.is_verified) score += 0.5;

  return { item: c, score, reasons };
}

const DAY = 86_400_000;

export function scoreEvent(v: Viewer, e: EventCandidate, now = Date.now()): Scored<EventCandidate> {
  let score = 0;
  const reasons: string[] = [];

  const sameCity = Boolean(city(v.location)) && city(v.location) === city(e.location);
  const sameCountry = Boolean(v.country) && norm(v.country) === norm(e.country);
  if (sameCity) {
    score += 3;
    reasons.push(`In ${e.location?.split(',')[0].trim()}, near you`);
  } else if (sameCountry) {
    score += 2;
    reasons.push(`In ${e.country}`);
  } else if (e.is_virtual) {
    score += 1;
    reasons.push('Online, join from anywhere');
  }

  const interests = [...(v.interests ?? []), ...(v.skills ?? []), ...(v.heritage_countries ?? [])];
  const tagHits = overlap(e.tags, interests);
  const text = norm(`${e.title} ${e.description}`);
  const textHits = interests.filter((i) => i.length > 2 && text.includes(norm(i)) && !tagHits.some((t) => norm(t) === norm(i)));
  const hits = [...tagHits, ...textHits];
  if (hits.length) {
    score += Math.min(hits.length * 2, 6);
    reasons.push(`Matches your interest in ${listPhrase(hits)}`);
  }

  if (e.friends_going > 0) {
    score += Math.min(e.friends_going * 2, 6);
    reasons.push(e.friends_going === 1 ? '1 of your connections is going' : `${e.friends_going} of your connections are going`);
  }

  const days = (new Date(e.start_date).getTime() - now) / DAY;
  if (days >= 0 && days <= 14) score += 1;
  if (e.is_free) score += 0.5;

  return { item: e, score, reasons };
}

/** Forums that fit common "looking for" answers, by forum slug. */
const LOOKING_FOR_FORUMS: Array<[RegExp, string]> = [
  [/job|career|work|hire|hiring/i, 'jobs-careers'],
  [/hous|flat|rent|home|accommodation/i, 'housing'],
  [/stud|educat|course|universit|school/i, 'education'],
  [/event|meet|social|friend/i, 'events-meetups'],
  [/food|cook|recipe/i, 'food-recipes'],
  [/cultur|community|music|art/i, 'culture-community'],
];

export function scoreTopic(v: Viewer, t: TopicCandidate, now = Date.now()): Scored<TopicCandidate> {
  let score = 0;
  const reasons: string[] = [];
  const text = norm(`${t.title} ${t.content}`);

  const terms = [
    ...(v.heritage_countries ?? []),
    ...(v.interests ?? []),
    ...(v.skills ?? []),
    v.profession ?? '',
    (v.location ?? '').split(',')[0].trim(),
  ].filter((x) => x && x.length > 2);
  const hits = Array.from(new Set(terms.filter((term) => text.includes(norm(term)))));
  if (hits.length) {
    score += Math.min(hits.length * 2, 6);
    reasons.push(`Mentions ${listPhrase(hits)}`);
  }

  const wants = [...(v.looking_for ?? []), ...(v.interests ?? [])].join(' ');
  const forumMatch = LOOKING_FOR_FORUMS.some(([re, slug]) => slug === t.forum_slug && re.test(wants));
  if (forumMatch) {
    score += 2;
    reasons.push('In a forum that fits what you’re looking for');
  }

  // New members: introductions are the easiest first post.
  const joinedDaysAgo = v.created_at ? (now - new Date(v.created_at).getTime()) / DAY : Infinity;
  if (t.forum_slug === 'introductions' && joinedDaysAgo < 14) {
    score += 2;
    reasons.push('Say hello to other new members');
  }

  score += Math.min(Math.log2(1 + t.replies_count), 3);
  if (t.replies_count >= 3 && !reasons.length) reasons.push(`${t.replies_count} replies so far`);
  const ageDays = (now - new Date(t.created_at).getTime()) / DAY;
  if (ageDays <= 7) score += 1;

  return { item: t, score, reasons };
}

export function scoreJob(v: Viewer, j: JobCandidate, now = Date.now()): Scored<JobCandidate> {
  let score = 0;
  const reasons: string[] = [];

  const skillHits = overlap(j.skills, v.skills);
  if (skillHits.length) {
    score += Math.min(skillHits.length * 2, 6);
    reasons.push(`Needs ${listPhrase(skillHits)}`);
  }
  const prof = norm(v.profession);
  if (prof && norm(j.title).includes(prof.split(' ')[0])) {
    score += 3;
    reasons.push(`Fits your work as ${v.profession}`);
  }
  if (Boolean(v.country) && norm(v.country) === norm(j.country)) {
    score += 2;
    if (!reasons.length) reasons.push(`Based in ${j.country}`);
  } else if (j.work_type === 'remote') {
    score += 1;
    if (!reasons.length) reasons.push('Remote');
  }
  if (j.visa_sponsorship) score += 0.5;
  if (j.is_diaspora_friendly) score += 0.5;
  if ((now - new Date(j.created_at).getTime()) / DAY <= 7) score += 0.5;

  return { item: j, score, reasons };
}

/** Highest score first, dropping anything with no real match. */
export function rank<T>(scored: Scored<T>[], minScore = 1): Scored<T>[] {
  return scored.filter((s) => s.score >= minScore).sort((a, b) => b.score - a.score);
}
