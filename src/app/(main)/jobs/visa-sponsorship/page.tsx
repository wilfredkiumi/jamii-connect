import type { Metadata } from 'next'
import Link from 'next/link'
import { MapPin } from 'lucide-react'
import { BlogMarkdown } from '@/components/blog/BlogMarkdown'
import { Breadcrumbs } from '@/components/features/Breadcrumbs'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { getSponsoredJobs } from '@/lib/directory'
import { MIN_LISTINGS_FOR_SEARCH } from '@/lib/shops'

export const dynamic = 'force-dynamic'

const PATH = '/jobs/visa-sponsorship'

export async function generateMetadata(): Promise<Metadata> {
  const jobs = await getSponsoredJobs()
  return {
    title: 'Visa sponsorship jobs in the UK — Join Jamii',
    description:
      'UK jobs from employers who say they can sponsor a work visa, and how to check an offer is genuine before you apply.',
    alternates: { canonical: PATH },
    robots: jobs.length < MIN_LISTINGS_FOR_SEARCH ? { index: false, follow: true } : undefined,
  }
}

// Checked against GOV.UK on 27 December 2026. Salary thresholds change, so
// recheck them before editing the date.
const GUIDE = `
## What a sponsored job needs

For a [Skilled Worker visa](https://www.gov.uk/skilled-worker-visa) you need a confirmed job offer before you apply. The employer must be approved by the Home Office, the job must be on the eligible list, and the employer must give you a certificate of sponsorship.

The usual minimum salary is £41,700 a year or the going rate for the job, whichever is higher. Some applicants can be paid less, including some under 26s and recent graduates. Listed health and education jobs follow national pay scales, with a minimum of £25,000.

**Care work has changed.** Care workers and senior care workers can extend, update or switch to a [Health and Care Worker visa](https://www.gov.uk/health-care-worker-visa/your-job) from inside the UK, but these jobs are not open to new applicants from abroad.

## Check the offer is genuine

1. **Look the employer up.** Every approved employer is on the government's [register of licensed sponsors](https://www.gov.uk/government/publications/register-of-licensed-sponsors-workers). If the name is not there, they cannot sponsor you.
2. **Do not pay for the job.** [Recruitment agencies cannot charge you a fee](https://www.gov.uk/agency-workers-your-rights/fees) for finding or trying to find you work.
3. **Ask for the occupation code.** You need the 4-digit code to check that the job is eligible and what it must pay.

An employer who posts here tells us they can sponsor. We do not check that for them, so check the register yourself.

*Checked against GOV.UK on 27 December 2026. This is general information, not immigration advice.*
`

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)

export default async function VisaSponsorshipJobsPage() {
  const jobs = await getSponsoredJobs()

  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <Breadcrumbs items={[{ label: 'Jobs', href: '/jobs' }, { label: 'Visa sponsorship', href: PATH }]} />
      <h1 className="text-display text-3xl font-bold text-[var(--clay)] md:text-4xl dark:text-[var(--clay-50)]">
        Visa sponsorship jobs in the UK
      </h1>
      <p className="mt-4 text-lg text-[var(--clay-600)] dark:text-[var(--clay-300)]">
        Jobs from employers who say they can sponsor a work visa, and how to check an offer before you apply.
      </p>

      <section className="mt-10">
        <h2 className="text-display mb-4 text-2xl font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
          Open jobs
        </h2>
        {jobs.length > 0 ? (
          <ul className="space-y-4">
            {jobs.map((job) => (
              <li key={job.id}>
                <Card className="py-0">
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
                      <Link href={`/jobs/${job.id}`} className="hover:text-[var(--terracotta)]">
                        {job.title}
                      </Link>
                    </h3>
                    <p className="mt-1 text-[var(--clay-600)] dark:text-[var(--clay-300)]">{job.company}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--clay-600)] dark:text-[var(--clay-300)]">
                      <span className="flex items-center gap-1">
                        <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" />
                        {job.location}
                      </span>
                      {job.salary_min != null && <span>From {money(job.salary_min, job.currency)}</span>}
                    </p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-lg bg-[var(--sand)] p-6 dark:bg-[var(--clay-800)]">
            <p className="text-[var(--clay-600)] dark:text-[var(--clay-300)]">
              No sponsored jobs are listed right now. The government&rsquo;s{' '}
              <a
                href="https://www.gov.uk/find-a-job"
                className="text-[var(--terracotta)] underline underline-offset-4 dark:text-[var(--gold-light)]"
              >
                Find a job
              </a>{' '}
              service is a good place to look in the meantime.
            </p>
          </div>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/jobs">See all jobs</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/jobs/post">Post a sponsored job</Link>
          </Button>
        </div>
      </section>

      <BlogMarkdown>{GUIDE}</BlogMarkdown>
    </div>
  )
}
