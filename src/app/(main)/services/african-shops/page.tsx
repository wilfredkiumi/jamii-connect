import type { Metadata } from 'next'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/features/Breadcrumbs'
import { AddShop, ShopList, ShopPicks } from '@/components/features/ShopDirectory'
import { getShops } from '@/lib/directory'
import { SHOP_PICKS } from '@/lib/shop-picks'
import { MIN_LISTINGS_FOR_SEARCH, citiesWithShops } from '@/lib/shops'

export const dynamic = 'force-dynamic'

const PATH = '/services/african-shops'

export async function generateMetadata(): Promise<Metadata> {
  const shops = await getShops()
  return {
    title: 'African and Caribbean shops near you — Join Jamii',
    description:
      'Find African and Caribbean food shops and grocers by city, from shops we recommend and shops our members run.',
    alternates: { canonical: PATH },
    robots: shops.length + SHOP_PICKS.length < MIN_LISTINGS_FOR_SEARCH ? { index: false, follow: true } : undefined,
  }
}

export default async function AfricanShopsPage() {
  const shops = await getShops()
  const cities = citiesWithShops([...SHOP_PICKS, ...shops])

  return (
    <div className="container mx-auto max-w-5xl px-4 py-12">
      <Breadcrumbs items={[{ label: 'Services', href: '/services' }, { label: 'African shops', href: PATH }]} />
      <h1 className="text-display text-3xl font-bold text-[var(--clay)] md:text-4xl dark:text-[var(--clay-50)]">
        African and Caribbean shops near you
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-[var(--clay-600)] dark:text-[var(--clay-300)]">
        Yam, plantain, unga, scotch bonnet, the right brand of seasoning. Find a shop near you that
        sells the food you grew up with.
      </p>

      {cities.length > 0 && (
        <nav aria-label="Shops by city" className="mt-8">
          <ul className="flex flex-wrap gap-3">
            {cities.map(({ city, count }) => (
              <li key={city.slug}>
                <Link
                  href={`${PATH}/${city.slug}`}
                  className="inline-block rounded-md border border-[var(--border)] px-4 py-2 text-[var(--clay)] hover:border-[var(--terracotta)] dark:text-[var(--clay-50)]"
                >
                  {city.name} ({count})
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <ShopPicks picks={SHOP_PICKS} />

      {shops.length > 0 && (
        <section className="mt-10">
          <h2 className="text-display mb-4 text-2xl font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
            Listed by members
          </h2>
          <ShopList shops={shops} />
        </section>
      )}

      <AddShop empty={false} />
    </div>
  )
}
