import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/features/Breadcrumbs'
import { AddShop, ShopList, ShopPicks, UnclaimedShops } from '@/components/features/ShopDirectory'
import { getShopDirectory } from '@/lib/directory'
import { SHOP_PICKS } from '@/lib/shop-picks'
import { MIN_LISTINGS_FOR_SEARCH, getShopCity, isInCity, unclaimedIn, type ShopCity } from '@/lib/shops'

export const dynamic = 'force-dynamic'

const picksIn = (city: ShopCity) => SHOP_PICKS.filter((p) => isInCity(p, city))

interface CityPageProps {
  params: Promise<{ city: string }>
}

async function loadCity(slug: string) {
  const { members, directory, claimable } = await getShopDirectory()
  const city = getShopCity(slug, directory)
  if (!city) return null
  const shops = members.filter((s) => isInCity(s, city))
  const picks = picksIn(city)
  const unclaimed = unclaimedIn(directory, city)
  return { city, shops, picks, unclaimed, claimable, total: shops.length + picks.length + unclaimed.length }
}

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  const found = await loadCity((await params).city)
  if (!found) return { title: 'City not found — Join Jamii' }
  const { city, total } = found
  return {
    title: `African and Caribbean shops in ${city.name} — Join Jamii`,
    description: `African and Caribbean food shops, grocers and butchers in ${city.name}, with addresses, phone numbers and maps.`,
    alternates: { canonical: `/services/african-shops/${city.slug}` },
    robots: total < MIN_LISTINGS_FOR_SEARCH ? { index: false, follow: true } : undefined,
  }
}

export default async function CityShopsPage({ params }: CityPageProps) {
  const found = await loadCity((await params).city)
  if (!found) notFound()
  const { city, shops, picks, unclaimed, claimable, total } = found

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
      {picks.length > 0 && <ShopPicks picks={picks} claimable={claimable} />}
      {shops.length > 0 && (
        <section className="mt-10">
          <h2 className="text-display mb-4 text-2xl font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
            Listed by members
          </h2>
          <ShopList shops={shops} />
        </section>
      )}
      {unclaimed.length > 0 && (
        <UnclaimedShops
          shops={unclaimed}
          heading={total > unclaimed.length ? `More shops in ${city.name}` : `Shops in ${city.name}`}
        />
      )}
      <AddShop place={city.name} empty={total === 0} />
    </div>
  )
}
