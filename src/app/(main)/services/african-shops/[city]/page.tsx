import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/features/Breadcrumbs'
import { AddShop, ShopList, ShopPicks, UnclaimedShops } from '@/components/features/ShopDirectory'
import { ShopFilters } from '@/components/features/ShopFilters'
import { getShopDirectory } from '@/lib/directory'
import { SHOP_PICKS } from '@/lib/shop-picks'
import {
  MIN_LISTINGS_FOR_SEARCH,
  getShopCity,
  isInCity,
  mentionsButcher,
  parseShopType,
  townOptions,
  unclaimedIn,
  type ShopCity,
} from '@/lib/shops'

export const dynamic = 'force-dynamic'

const picksIn = (city: ShopCity) => SHOP_PICKS.filter((p) => isInCity(p, city))

interface CityPageProps {
  params: Promise<{ city: string }>
  searchParams: Promise<{ type?: string | string[] }>
}

async function loadCity(slug: string) {
  const { members, directory, claimable } = await getShopDirectory()
  const city = getShopCity(slug, directory)
  if (!city) return null
  const shops = members.filter((s) => isInCity(s, city))
  const picks = picksIn(city)
  const unclaimed = unclaimedIn(directory, city)
  const towns = townOptions([...SHOP_PICKS, ...members], directory)
  return { city, shops, picks, unclaimed, claimable, towns, total: shops.length + picks.length + unclaimed.length }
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

export default async function CityShopsPage({ params, searchParams }: CityPageProps) {
  const found = await loadCity((await params).city)
  if (!found) notFound()
  const { city, claimable, towns, total } = found
  const type = parseShopType((await searchParams).type)
  const butchersOnly = type === 'butcher'
  const picks = found.picks.filter((p) => !butchersOnly || mentionsButcher(p.description, ...p.goodFor))
  const shops = found.shops.filter((s) => !butchersOnly || mentionsButcher(s.service_name, s.description))
  const unclaimed = found.unclaimed.filter((s) => !butchersOnly || s.is_butcher)
  const showing = picks.length + shops.length + unclaimed.length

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
      <ShopFilters key={`${city.slug}-${type}`} towns={towns} country={city.country} town={city.slug} type={type} />
      {butchersOnly && total > 0 && (
        <p className="mt-6 text-[var(--clay-600)] dark:text-[var(--clay-300)]">
          {showing === 0
            ? `We don’t know of a butcher or meat counter in ${city.name} yet.`
            : `Showing ${showing} of ${total} shops. Others may sell meat too, so it’s worth asking.`}{' '}
          <Link
            href={`/services/african-shops/${city.slug}`}
            className="text-[var(--terracotta)] underline underline-offset-4 dark:text-[var(--gold-light)]"
          >
            See all shops in {city.name}
          </Link>
        </p>
      )}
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
          heading={showing > unclaimed.length ? `More shops in ${city.name}` : `Shops in ${city.name}`}
        />
      )}
      <AddShop place={city.name} empty={total === 0} />
    </div>
  )
}
