import { cache } from 'react'
import type { Metadata } from 'next'
import { ListingSummary } from '@/components/features/listings/ListingSummary'
import { getEvent } from '@/lib/db/events'
import { eventFacts, shorten } from '@/lib/listing-facts'
import EventDetail from './EventDetail'

interface Props {
  params: Promise<{ id: string }>
}

const load = cache((id: string) => getEvent(id))

const loadOrNull = (id: string) =>
  load(id).catch((error) => {
    // The browser loads the listing again, so the page still works without it.
    console.error('Could not load the event for the server-rendered page', error)
    return null
  })

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await loadOrNull((await params).id)
  if (!event) return {}
  const title = event.title
  const description = shorten(event.description)
  const url = `/events/${event.id}`
  return {
    title: `${title} — Join Jamii`,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url },
  }
}

export default async function Page({ params }: Props) {
  const event = await loadOrNull((await params).id)

  return (
    <EventDetail>
      {event && (
        <ListingSummary
          title={event.title}
          facts={eventFacts(event)}
          description={event.description}
        />
      )}
    </EventDetail>
  )
}
