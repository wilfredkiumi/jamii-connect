export const dynamic = 'force-dynamic';

import { pageLimit, pageOffset } from '@/lib/api/pagination';
import { parseBody, jobCreateSchema } from '@/lib/validation/schemas';
import { NextRequest, NextResponse } from 'next/server';
import { listJobs, createJob } from '@/lib/db/jobs';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { flagForReview, refusal, screenContent } from '@/lib/ai/moderation';
import { requireDiasporaLister } from '@/lib/trust/guard';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const jobs = await listJobs({
    limit: pageLimit(searchParams.get('limit')),
    offset: pageOffset(searchParams.get('offset')),
    q: searchParams.get('q') || undefined,
    job_type: searchParams.get('job_type') || undefined,
    work_type: searchParams.get('work_type') || undefined,
    experience_level: searchParams.get('experience_level') || undefined,
    country: searchParams.get('country') || undefined,
    is_diaspora_friendly: searchParams.get('diaspora_friendly') === 'true' ? true : undefined,
    visa_sponsorship: searchParams.get('visa_sponsorship') === 'true' ? true : undefined,
  });

  return NextResponse.json(jobs);
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const limited = await requireDiasporaLister(auth.profile, 'post jobs');
  if (limited) return limited;

  const parsed = await parseBody(request, jobCreateSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const screen = await screenContent('job advert', `${parsed.data.title} at ${parsed.data.company}\n\n${parsed.data.description}\n${(parsed.data.requirements ?? []).join('\n')}\nApply: ${parsed.data.application_url ?? ''} ${parsed.data.application_email ?? ''}`);
  const blocked = refusal(screen);
  if (blocked) return blocked;
  const job = await createJob({
    ...parsed.data,
    company_logo: parsed.data.company_logo ?? null,
    salary_min: parsed.data.salary_min ?? null,
    salary_max: parsed.data.salary_max ?? null,
    company_size: parsed.data.company_size ?? null,
    industry: parsed.data.industry ?? null,
    application_url: parsed.data.application_url ?? null,
    application_email: parsed.data.application_email ?? null,
    expires_at: parsed.data.expires_at ?? null,
    is_active: true,
    tier: 'standard',
    posted_by: auth.profile.id,
  });
  await flagForReview(screen, 'job', job.id);
  return NextResponse.json(job, { status: 201 });
}
