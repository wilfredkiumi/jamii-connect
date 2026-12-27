import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Breadcrumbs } from '@/components/features/Breadcrumbs'
import { AddShop, ShopList, ShopPicks } from '@/components/features/ShopDirectory'
import { ShopFilters } from '@/components/features/ShopFilters'
import { getShopDirectory } from '@/lib/directory'
import { SHOP_PICKS } from '@/lib/shop-picks'
import { MIN_LISTINGS_FOR_SEARCH, getShopCity, parseShopType, townOptions } from '@/lib/shops'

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

interface ShopsPageProps {
  searchParams: Promise<{ town?: string | string[]; type?: string | string[] }>
}

export default async function AfricanShopsPage({ searchParams }: ShopsPageProps) {
  const { town, type } = await searchParams
  const { members: shops, directory, claimable } = await getShopDirectory()

  // The dropdowns send people here first. Each town has its own page.
  const chosen = typeof town === 'string' ? getShopCity(town, directory) : undefined
  if (chosen) redirect(`${PATH}/${chosen.slug}${parseShopType(type) === 'butcher' ? '?type=butcher' : ''}`)

  const towns = townOptions([...SHOP_PICKS, ...shops], directory)
  const withShops = towns.filter((t) => t.count > 0)
  const countries = [...new Set(withShops.map((t) => t.country))]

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

      <ShopFilters towns={towns} country="United Kingdom" />

      <ShopPicks picks={SHOP_PICKS} claimable={claimable} />

      {shops.length > 0 && (
        <section className="mt-10">
          <h2 className="text-display mb-4 text-2xl font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
            Listed by members
          </h2>
          <ShopList shops={shops} />
        </section>
      )}

      {/* Plain links, so every town page can be found without using the dropdowns. */}
      <nav aria-label="All towns with shops" className="mt-10">
        <details>
          <summary className="cursor-pointer py-2 font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
            See all {withShops.length} towns
          </summary>
          {countries.map((country) => (
            <div key={country} className="mt-4">
              <h2 className="font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">{country}</h2>
              <ul className="mt-2 columns-2 gap-6 text-sm sm:columns-3 lg:columns-4">
                {withShops
                  .filter((t) => t.country === country)
                  .map((t) => (
                    <li key={t.slug} className="break-inside-avoid">
                      <Link
                        href={`${PATH}/${t.slug}`}
                        prefetch={false}
                        className="inline-block py-1.5 text-[var(--clay-600)] hover:text-[var(--terracotta)] hover:underline dark:text-[var(--clay-300)]"
                      >
                        {t.name} ({t.count})
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </details>
      </nav>

      <AddShop empty={false} />
    </div>
  )
}
