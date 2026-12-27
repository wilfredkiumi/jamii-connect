import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/features/Breadcrumbs'
import { AddShop, ShopList } from '@/components/features/ShopDirectory'
import { getShops } from '@/lib/directory'
import { MIN_LISTINGS_FOR_SEARCH, getShopCity, isInCity } from '@/lib/shops'

export const dynamic = 'force-dynamic'

interface CityPageProps {
  params: Promise<{ city: string }>
}

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  const city = getShopCity((await params).city)
  if (!city) return { title: 'City not found — Join Jamii' }
  const shops = (await getShops()).filter((s) => isInCity(s, city))
  return {
    title: `African and Caribbean shops in ${city.name} — Join Jamii`,
    description: `African and Caribbean food shops and grocers in ${city.name}, listed by the people who run them.`,
    alternates: { canonical: `/services/african-shops/${city.slug}` },
    robots: shops.length < MIN_LISTINGS_FOR_SEARCH ? { index: false, follow: true } : undefined,
  }
}

export default async function CityShopsPage({ params }: CityPageProps) {
  const city = getShopCity((await params).city)
  if (!city) notFound()
  const shops = (await getShops()).filter((s) => isInCity(s, city))

  return (
    <div className="container mx-auto max-w-5xl px-4 py-12">
      <Breadcrumbs
        items={[
          { label: 'Services', href: '/services' },
          { label: 'African shops', href: '/services/african-shops' },
          { label: city.name, href: `/services/african-shops/${city.slug}` },
        ]}
      />
      <h1 className="text-display mb-8 text-3xl font-bold text-[var(--clay)] md:text-4xl dark:text-[var(--clay-50)]">
        African and Caribbean shops in {city.name}
      </h1>
      {shops.length > 0 && (
        <>
          <h2 className="sr-only">Shops</h2>
          <ShopList shops={shops} />
        </>
      )}
      <AddShop place={city.name} empty={shops.length === 0} />
    </div>
  )
}
