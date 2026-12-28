import { cache } from 'react'
import type { Metadata } from 'next'
import { ListingSummary } from '@/components/features/listings/ListingSummary'
import { isUuid } from '@/lib/db'
import { getServiceWithProvider } from '@/lib/db/services'
import { serviceFacts, shorten } from '@/lib/listing-facts'
import ServiceDetail from './ServiceDetail'

interface Props {
  params: Promise<{ id: string }>
}

// A paused service is only for its owner, whose browser loads it separately.
const load = cache(async (id: string) => {
  const service = isUuid(id) ? await getServiceWithProvider(id) : null
  return service?.is_active ? service : null
})

const loadOrNull = (id: string) =>
  load(id).catch((error) => {
    // The browser loads the listing again, so the page still works without it.
    console.error('Could not load the service for the server-rendered page', error)
    return null
  })

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = await loadOrNull((await params).id)
  if (!service) return {}
  const title = service.service_name
  const description = shorten(service.description)
  const url = `/services/${service.id}`
  return {
    title: `${title} — Join Jamii`,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url },
  }
}

export default async function Page({ params }: Props) {
  const service = await loadOrNull((await params).id)

  return (
    <ServiceDetail>
      {service && (
        <ListingSummary
          title={service.service_name}
          facts={serviceFacts(service)}
          description={service.description}
        />
      )}
    </ServiceDetail>
  )
}
