import type { Metadata } from 'next'
import { ListingList } from '@/components/features/listings/ListingSummary'
import { listEvents } from '@/lib/db/events'
import { eventFacts, shorten } from '@/lib/listing-facts'
import EventsBrowser from './EventsBrowser'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  description: 'Upcoming cultural, networking and social events for the African and Caribbean diaspora.',
  alternates: { canonical: '/events' },
}

export default async function Page() {
  const events = await listEvents({ limit: 50 }).catch((error) => {
    // The browser loads the list again, so the page still works without it.
    console.error('Could not load events for the server-rendered list', error)
    return []
  })

  return (
    <EventsBrowser>
      <ListingList
        title="Diaspora Events"
        intro="Discover and attend events that celebrate our heritage, build connections, and create opportunities across the African & Caribbean diaspora community."
        empty="No upcoming events yet."
        items={events.map((item) => ({
          href: `/events/${item.id}`,
          title: item.title,
          facts: eventFacts(item),
          description: shorten(item.description, 300),
        }))}
      />
    </EventsBrowser>
  )
}
