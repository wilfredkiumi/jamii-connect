import { describe, expect, it } from 'vitest';
import {
  eventCreateSchema,
  jobCreateSchema,
  postCreateSchema,
  profileUpdateSchema,
  reportSchema,
  jobUpdateSchema,
  eventUpdateSchema,
  serviceUpdateSchema,
} from '../schemas';

const validJob = {
  title: 'Software Engineer',
  company: 'Acme',
  location: 'London',
  country: 'United Kingdom',
  job_type: 'full-time',
  work_type: 'hybrid',
  description: 'Build things with a friendly team in London.',
  experience_level: 'mid',
  application_url: 'https://example.com/apply',
};

describe('jobCreateSchema', () => {
  it('accepts a valid job and defaults currency to GBP', () => {
    const r = jobCreateSchema.parse(validJob);
    expect(r.currency).toBe('GBP');
    expect(r.skills).toEqual([]);
  });

  it('strips fields members must not set, such as tier', () => {
    const r = jobCreateSchema.parse({ ...validJob, tier: 'featured', featured_until: '2099-01-01' });
    expect(r).not.toHaveProperty('tier');
    expect(r).not.toHaveProperty('featured_until');
  });

  it('requires a way to apply', () => {
    const { application_url: _omit, ...noApply } = validJob;
    void _omit;
    expect(jobCreateSchema.safeParse(noApply).success).toBe(false);
  });

  it('rejects javascript: links', () => {
    expect(
      jobCreateSchema.safeParse({ ...validJob, application_url: 'javascript:alert(1)' }).success
    ).toBe(false);
  });

  it('turns empty optional fields into null', () => {
    const r = jobCreateSchema.parse({ ...validJob, industry: '', salary_min: '' });
    expect(r.industry).toBeNull();
    expect(r.salary_min).toBeNull();
  });
});

describe('eventCreateSchema', () => {
  const base = {
    title: 'Diaspora meetup',
    description: 'An evening of networking.',
    start_date: '2027-02-01T18:00:00.000Z',
    event_type: 'networking',
  };

  it('accepts a free event', () => {
    expect(eventCreateSchema.safeParse({ ...base, is_free: true }).success).toBe(true);
  });

  it('rejects a paid event without a price', () => {
    expect(eventCreateSchema.safeParse({ ...base, is_free: false }).success).toBe(false);
  });

  it('requires a booking link for paid events while ticket sales are off', () => {
    expect(eventCreateSchema.safeParse({ ...base, is_free: false, price: 10 }).success).toBe(false);
    expect(
      eventCreateSchema.safeParse({
        ...base,
        is_free: false,
        price: 10,
        registration_url: 'https://tickets.example.com/meetup',
      }).success
    ).toBe(true);
  });

  it('rejects an end date before the start', () => {
    expect(
      eventCreateSchema.safeParse({ ...base, end_date: '2027-01-01T18:00:00.000Z' }).success
    ).toBe(false);
  });
});

describe('postCreateSchema', () => {
  it('rejects empty posts', () => {
    expect(postCreateSchema.safeParse({ content: '   ' }).success).toBe(false);
  });
});

describe('profileUpdateSchema', () => {
  it('leaves omitted list fields out rather than clearing them', () => {
    const r = profileUpdateSchema.parse({ bio: 'Hello' });
    expect(r).not.toHaveProperty('skills');
  });

  it('drops system-owned fields', () => {
    const r = profileUpdateSchema.parse({ is_verified: true, email: 'x@example.com' });
    expect(r).toEqual({});
  });
});

describe('reportSchema', () => {
  it('requires a known reason', () => {
    expect(
      reportSchema.safeParse({
        content_type: 'post',
        content_id: '6f1c8c3e-8a8f-4d4a-9a39-1a2b3c4d5e6f',
        reason: 'because',
      }).success
    ).toBe(false);
  });
});

describe('edit schemas leave unsent fields alone', () => {
  it('closing a job does not reset other fields to their defaults', () => {
    expect(jobUpdateSchema.parse({ is_active: false })).toEqual({ is_active: false })
  })

  it('renaming an event does not make it free or change its currency', () => {
    expect(eventUpdateSchema.parse({ title: 'New name' })).toEqual({ title: 'New name' })
  })

  it('services can be paused, and owner-only fields are stripped', () => {
    expect(serviceUpdateSchema.parse({ is_active: false, is_featured: true })).toEqual({ is_active: false })
  })
})
