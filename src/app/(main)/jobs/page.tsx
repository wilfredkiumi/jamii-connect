import type { Metadata } from 'next'
import { ListingList } from '@/components/features/listings/ListingSummary'
import { listJobs } from '@/lib/db/jobs'
import { isJobOpen, jobFacts, shorten } from '@/lib/listing-facts'
import JobsBrowser from './JobsBrowser'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  description: 'Jobs for the African and Caribbean diaspora, including UK roles with visa sponsorship.',
  alternates: { canonical: '/jobs' },
}

export default async function Page() {
  const jobs = await listJobs({ limit: 50 }).catch((error) => {
    // The browser loads the list again, so the page still works without it.
    console.error('Could not load jobs for the server-rendered list', error)
    return []
  })

  return (
    <JobsBrowser>
      <ListingList
        title="Diaspora Job Board"
        intro="Discover opportunities that value your unique perspective and cultural background. Connect with employers who understand the diaspora experience."
        empty="No open jobs yet."
        more={{ href: '/jobs/visa-sponsorship', label: 'UK jobs with visa sponsorship' }}
        items={jobs.filter(isJobOpen).map((item) => ({
          href: `/jobs/${item.id}`,
          title: item.title,
          facts: jobFacts(item),
          description: shorten(item.description, 300),
        }))}
      />
    </JobsBrowser>
  )
}
