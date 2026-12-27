import type { Metadata } from 'next'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/features/Breadcrumbs'
import { AddShop, ShopList, ShopPicks } from '@/components/features/ShopDirectory'
import { getShopDirectory } from '@/lib/directory'
import { SHOP_PICKS } from '@/lib/shop-picks'
import { MIN_LISTINGS_FOR_SEARCH, citiesWithShops } from '@/lib/shops'

export const dynamic = 'force-dynamic'

const PATH = '/services/african-shops'

export async function generateMetadata(): Promise<Metadata> {
  const { members, directory } = await getShopDirectory()
  const total = members.length + SHOP_PICKS.length + directory.filter((s) => s.status === 'listed').length
  return {
    title: 'African and Caribbean shops near you — Join Jamii',
    description:
      'Find African and Caribbean food shops, grocers and butchers in your town, with addresses, phone numbers and maps.',
    alternates: { canonical: PATH },
    robots: total < MIN_LISTINGS_FOR_SEARCH ? { index: false, follow: true } : undefined,
  }
}

export default async function AfricanShopsPage() {
  const { members: shops, directory, claimable } = await getShopDirectory()
  const cities = citiesWithShops([...SHOP_PICKS, ...shops], directory)
  const big = cities.filter((c) => c.count >= MIN_LISTINGS_FOR_SEARCH)
  const small = cities
    .filter((c) => c.count < MIN_LISTINGS_FOR_SEARCH)
    .sort((a, b) => a.city.name.localeCompare(b.city.name))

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
        <nav aria-labelledby="shops-by-town" className="mt-10">
          <h2 id="shops-by-town" className="text-display text-2xl font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
            Choose your town
          </h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {big.map(({ city, count }) => (
              <li key={city.slug}>
                <Link
                  href={`${PATH}/${city.slug}`}
                  prefetch={false}
                  className="inline-block rounded-md border border-[var(--border)] px-4 py-2 text-[var(--clay)] hover:border-[var(--terracotta)] dark:text-[var(--clay-50)]"
                >
                  {city.name} ({count})
                </Link>
              </li>
            ))}
          </ul>
          {small.length > 0 && (
            <>
              <h3 className="mt-8 font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">Towns with one or two shops</h3>
              <ul className="mt-2 columns-2 gap-6 text-sm sm:columns-3 lg:columns-4">
                {small.map(({ city }) => (
                  <li key={city.slug} className="break-inside-avoid">
                    <Link
                      href={`${PATH}/${city.slug}`}
                      prefetch={false}
                      className="inline-block py-1.5 text-[var(--clay-600)] hover:text-[var(--terracotta)] hover:underline dark:text-[var(--clay-300)]"
                    >
                      {city.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </nav>
      )}

      <ShopPicks picks={SHOP_PICKS} claimable={claimable} />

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
