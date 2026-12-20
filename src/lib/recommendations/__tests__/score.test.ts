import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db', () => ({ query: vi.fn(), queryOne: vi.fn() }));
vi.mock('next/cache', () => ({ unstable_cache: (fn: () => unknown) => fn }));
vi.mock('@/lib/ai/bedrock', () => ({ generateJson: vi.fn() }));

import { city, rank, scoreEvent, scoreJob, scorePerson, scoreTopic, type PersonCandidate, type Viewer } from '../score';
import { mergePicks } from '..';

const viewer: Viewer = {
  id: 'me',
  full_name: 'Amara Okafor',
  bio: null,
  country: 'United Kingdom',
  location: 'Manchester, United Kingdom',
  heritage_countries: ['Nigeria'],
  profession: 'Software Engineer',
  company: null,
  skills: ['TypeScript'],
  interests: ['Afrobeats', 'Football'],
  looking_for: ['jobs'],
  is_mentor: false,
  is_seeking_mentorship: true,
  created_at: new Date().toISOString(),
};

const person = (over: Partial<PersonCandidate> = {}): PersonCandidate => ({
  id: 'p',
  full_name: 'Tobi',
  username: null,
  avatar_url: null,
  bio: null,
  country: null,
  location: null,
  heritage_countries: [],
  profession: null,
  company: null,
  skills: [],
  interests: [],
  is_mentor: false,
  is_seeking_mentorship: false,
  is_verified: false,
  mutual_count: 0,
  ...over,
});

describe('scorePerson', () => {
  it('ranks shared origin and city above a stranger, with factual reasons', () => {
    const match = scorePerson(viewer, person({ heritage_countries: ['nigeria'], location: 'Manchester, UK', mutual_count: 2 }));
    const stranger = scorePerson(viewer, person({ heritage_countries: ['Jamaica'], location: 'Toronto' }));
    expect(match.score).toBeGreaterThan(stranger.score);
    expect(match.reasons).toEqual(['Also from nigeria', 'Lives in Manchester too', '2 mutual connections']);
    expect(stranger.reasons).toEqual([]);
  });

  it('pairs mentees with mentors', () => {
    expect(scorePerson(viewer, person({ is_mentor: true })).reasons).toContain('Offers mentoring');
  });

  it('city() takes the first part of a location', () => {
    expect(city(' Leeds , UK')).toBe('leeds');
    expect(city(null)).toBe('');
  });
});

describe('scoreEvent / scoreTopic / scoreJob', () => {
  const now = Date.parse('2026-12-20T12:00:00Z');

  it('likes nearby events that match interests and have friends going', () => {
    const s = scoreEvent(
      viewer,
      {
        id: 'e', title: 'Afrobeats night', description: '', start_date: '2026-12-27T19:00:00Z', location: 'Manchester',
        country: 'United Kingdom', is_virtual: false, event_type: 'social', is_free: true, tags: ['afrobeats'],
        image_url: null, current_attendees: 10, friends_going: 1,
      },
      now
    );
    expect(s.reasons).toEqual(['In Manchester, near you', 'Matches your interest in afrobeats', '1 of your connections is going']);
  });

  it('points new members to introductions and job seekers to the jobs forum', () => {
    const base = { id: 't', category_slug: 'general', slug: 's', title: 'Hello', content: '', replies_count: 0, views_count: 0, created_at: '2026-12-19T00:00:00Z' };
    expect(scoreTopic(viewer, { ...base, forum_slug: 'introductions' }, now).reasons).toContain('Say hello to other new members');
    expect(scoreTopic(viewer, { ...base, forum_slug: 'jobs-careers' }, now).score).toBeGreaterThan(
      scoreTopic(viewer, { ...base, forum_slug: 'food-recipes' }, now).score
    );
  });

  it('matches jobs on skills and profession', () => {
    const s = scoreJob(viewer, {
      id: 'j', title: 'Software Developer', company: 'Acme', location: 'Leeds', country: 'United Kingdom',
      work_type: 'hybrid', job_type: 'full-time', skills: ['typescript'], industry: null, visa_sponsorship: false,
      is_diaspora_friendly: true, created_at: '2026-12-19T00:00:00Z',
    }, now);
    expect(s.reasons[0]).toBe('Needs typescript');
    expect(s.score).toBeGreaterThanOrEqual(7);
  });

  it('rank drops weak matches', () => {
    expect(rank([{ item: 1, score: 0.5, reasons: [] }, { item: 2, score: 3, reasons: [] }]).map((s) => s.item)).toEqual([2]);
  });
});

describe('mergePicks', () => {
  const ranked = [
    { item: { id: 'a' }, score: 5, reasons: ['rule a'] },
    { item: { id: 'b' }, score: 4, reasons: ['rule b'] },
  ];

  it('uses the AI order and reasons, ignoring ids it was never shown', () => {
    const out = mergePicks(ranked, [{ id: 'b', reason: 'Both nurses in Leeds' }, { id: 'zzz', reason: 'made up' }, { id: 'a', reason: '' }], 5);
    expect(out).toEqual([
      { item: { id: 'b' }, reason: 'Both nurses in Leeds' },
      { item: { id: 'a' }, reason: 'rule a' },
    ]);
  });

  it('falls back to rule order when AI is off', () => {
    expect(mergePicks(ranked, undefined, 1)).toEqual([{ item: { id: 'a' }, reason: 'rule a' }]);
  });
});
