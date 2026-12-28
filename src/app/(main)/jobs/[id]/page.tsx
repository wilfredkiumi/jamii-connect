import { cache } from 'react'
import type { Metadata } from 'next'
import { ListingSummary } from '@/components/features/listings/ListingSummary'
import { getJob } from '@/lib/db/jobs'
import { isJobOpen, jobFacts, shorten } from '@/lib/listing-facts'
import JobDetail from './JobDetail'

interface Props {
  params: Promise<{ id: string }>
}

const load = cache((id: string) => getJob(id))

const loadOrNull = (id: string) =>
  load(id).catch((error) => {
    // The browser loads the listing again, so the page still works without it.
    console.error('Could not load the job for the server-rendered page', error)
    return null
  })

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = await loadOrNull((await params).id)
  if (!job) return {}
  const title = job.title
  const description = shorten(job.description)
  const url = `/jobs/${job.id}`
  return {
    title: `${title} — Join Jamii`,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url },
    // Closed jobs stay readable from old links but out of search results.
    robots: isJobOpen(job) ? undefined : { index: false, follow: true },
  }
}

export default async function Page({ params }: Props) {
  const job = await loadOrNull((await params).id)

  return (
    <JobDetail>
      {job && (
        <ListingSummary
          title={job.title}
          facts={jobFacts(job)}
          description={job.description}
          lists={[
            { title: 'Requirements', items: job.requirements },
            { title: 'Benefits', items: job.benefits },
            { title: 'Skills', items: job.skills },
          ]}
        />
      )}
    </JobDetail>
  )
}
