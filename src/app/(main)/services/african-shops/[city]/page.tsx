import type { Metadata } from 'next'
import { getShopDirectory } from '@/lib/directory'
import { allShopCities } from '@/lib/shops'
import { CityShops, cityMetadata } from './city-shops'

// Built once and served from the CDN, because crawlers visit every town. When
// shops change, refreshShopPages() renews them; the daily rebuild is a backstop.
export const revalidate = 86400

interface CityPageProps {
  params: Promise<{ city: string }>
}

export async function generateStaticParams() {
  try {
    const { directory } = await getShopDirectory({ strict: true })
    return allShopCities(directory).map((c) => ({ city: c.slug }))
  } catch (error) {
    // No database at build time (CI): each page is made on its first visit instead.
    console.warn('Shop pages: not built in advance', error instanceof Error ? error.message : error)
    return []
  }
}

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  return cityMetadata((await params).city)
}

export default async function CityShopsPage({ params }: CityPageProps) {
  return <CityShops slug={(await params).city} />
}
