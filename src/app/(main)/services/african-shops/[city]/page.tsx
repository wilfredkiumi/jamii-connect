import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/features/Breadcrumbs'
import { AddShop, ShopList, ShopPicks } from '@/components/features/ShopDirectory'
import { getShops } from '@/lib/directory'
import { SHOP_PICKS } from '@/lib/shop-picks'
import { MIN_LISTINGS_FOR_SEARCH, getShopCity, isInCity, type ShopCity } from '@/lib/shops'

export const dynamic = 'force-dynamic'

const picksIn = (city: ShopCity) => SHOP_PICKS.filter((p) => isInCity(p, city))

interface CityPageProps {
  params: Promise<{ city: string }>
}

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  const city = getShopCity((await params).city)
  if (!city) return { title: 'City not found — Join Jamii' }
  const shops = (await getShops()).filter((s) => isInCity(s, city))
  return {
    title: `African and Caribbean shops in ${city.name} — Join Jamii`,
    description: `African and Caribbean food shops and grocers in ${city.name}, from shops we recommend and shops our members run.`,
    alternates: { canonical: `/services/african-shops/${city.slug}` },
    robots: shops.length + picksIn(city).length < MIN_LISTINGS_FOR_SEARCH ? { index: false, follow: true } : undefined,
  }
}

export default async function CityShopsPage({ params }: CityPageProps) {
  const city = getShopCity((await params).city)
  if (!city) notFound()
  const shops = (await getShops()).filter((s) => isInCity(s, city))

  const picks = picksIn(city)

  return (
    <div className="container mx-auto max-w-5xl px-4 py-12">
      <Breadcrumbs
        items={[
          { label: 'Services', href: '/services' },
          { label: 'African shops', href: '/services/african-shops' },
          { label: city.name, href: `/services/african-shops/${city.slug}` },
        ]}
      />
      <h1 className="text-display text-3xl font-bold text-[var(--clay)] md:text-4xl dark:text-[var(--clay-50)]">
        African and Caribbean shops in {city.name}
      </h1>
      {picks.length > 0 && <ShopPicks picks={picks} />}
      {shops.length > 0 && (
        <section className="mt-10">
          <h2 className="text-display mb-4 text-2xl font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
            Listed by members
          </h2>
          <ShopList shops={shops} />
        </section>
      )}
      <AddShop place={city.name} empty={shops.length + picks.length === 0} />
    </div>
  )
}
