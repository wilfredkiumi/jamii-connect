import type { Metadata } from 'next'
import { ListingList } from '@/components/features/listings/ListingSummary'
import { listServices } from '@/lib/db/services'
import { serviceFacts, shorten } from '@/lib/listing-facts'
import ServicesBrowser from './ServicesBrowser'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  description: 'Professional services from the African and Caribbean diaspora, and a directory of African and Caribbean shops.',
  alternates: { canonical: '/services' },
}

export default async function Page() {
  const services = await listServices({ limit: 50 }).catch((error) => {
    // The browser loads the list again, so the page still works without it.
    console.error('Could not load services for the server-rendered list', error)
    return []
  })

  return (
    <ServicesBrowser>
      <ListingList
        title="Diaspora Services Directory"
        intro="Discover professional services offered by talented members of the African and Caribbean diaspora community worldwide."
        empty="No services listed yet."
        more={{ href: '/services/african-shops', label: 'Find an African or Caribbean shop near you' }}
        items={services.map((item) => ({
          href: `/services/${item.id}`,
          title: item.service_name,
          facts: serviceFacts(item),
          description: shorten(item.description, 300),
        }))}
      />
    </ServicesBrowser>
  )
}
