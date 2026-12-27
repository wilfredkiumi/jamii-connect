import Link from 'next/link'
import { MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { ShopPick } from '@/lib/shop-picks'
import { shopAddress, type DirectoryShop } from '@/lib/shops'
import type { ServiceWithProvider } from '@/types/database'

const LINK = 'inline-block py-1 underline underline-offset-4 text-[var(--terracotta)] dark:text-[var(--gold-light)]'

export function ShopList({ shops }: { shops: ServiceWithProvider[] }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2">
      {shops.map((shop) => (
        <li key={shop.id}>
          <Card className="h-full py-0">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
                <Link href={`/services/${shop.id}`} className="hover:text-[var(--terracotta)]">
                  {shop.service_name}
                </Link>
              </h3>
              {shop.location && (
                <p className="mt-1 flex items-center gap-1 text-sm text-[var(--clay-600)] dark:text-[var(--clay-300)]">
                  <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" />
                  {shop.location}
                </p>
              )}
              <p className="mt-3 line-clamp-3 text-sm text-[var(--clay-600)] dark:text-[var(--clay-300)]">
                {shop.description}
              </p>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  )
}

/** Shops the team recommends. They are not member listings, so they link to the shop's own site. */
export function ShopPicks({ picks, claimable }: { picks: ShopPick[]; claimable: Map<string, string> }) {
  return (
    <section className="mt-10">
      <h2 className="text-display mb-4 text-2xl font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
        {picks.length === 1 ? 'A shop we recommend' : 'Shops we recommend'}
      </h2>
      <ul className="grid gap-6">
        {picks.map((pick) => (
          <li key={pick.name}>
            <Card className="py-0">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">{pick.name}</h3>
                <p className="mt-1 flex items-center gap-1 text-sm text-[var(--clay-600)] dark:text-[var(--clay-300)]">
                  <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" />
                  {pick.location}
                </p>
                <p className="mt-3 max-w-2xl text-[var(--clay-600)] dark:text-[var(--clay-300)]">{pick.description}</p>
                <p className="mt-3 max-w-2xl text-sm text-[var(--clay-600)] dark:text-[var(--clay-300)]">
                  <span className="font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">Go for:</span>{' '}
                  {pick.goodFor.join(', ')}. Stock changes, so check before you travel.
                </p>
                <a
                  href={pick.website}
                  className="mt-4 inline-block text-[var(--terracotta)] underline underline-offset-4 dark:text-[var(--gold-light)]"
                >
                  Visit the {pick.name} website
                </a>
                {claimable.has(pick.name) && (
                  <p className="mt-2 text-sm text-[var(--clay-600)] dark:text-[var(--clay-300)]">
                    Is this your shop?{' '}
                    <Link href={claimPath(claimable.get(pick.name)!)} className={LINK}>
                      Claim it<span className="sr-only">: {pick.name}</span>
                    </Link>
                  </p>
                )}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}

function claimPath(slug: string): string {
  return `/services/african-shops/claim/${slug}`
}

/** Shops from public place data and members' suggestions. Nobody has checked them with the shop, so the page says so. */
export function UnclaimedShops({ shops, heading }: { shops: DirectoryShop[]; heading: string }) {
  return (
    <section className="mt-10">
      <h2 className="text-display text-2xl font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">{heading}</h2>
      <p className="mt-2 max-w-2xl text-[var(--clay-600)] dark:text-[var(--clay-300)]">
        We found these in public listings or members suggested them. We haven&rsquo;t checked them with the shops, so call or look them up before
        you travel. If one is yours, claim it to add your hours and what you sell.
      </p>
      <ul className="mt-6 grid gap-x-10 sm:grid-cols-2">
        {shops.map((shop) => {
          const address = shopAddress(shop)
          const mapQuery = encodeURIComponent(`${shop.name}, ${address}`)
          const mistake = encodeURIComponent(`Shop listing: ${shop.name}, ${shop.postcode}`)
          return (
            <li key={shop.id} className="border-t border-[var(--border)] py-5">
              <h3 className="font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
                {shop.name}
                {shop.is_butcher && (
                  <span className="ml-2 text-sm font-normal text-[var(--clay-600)] dark:text-[var(--clay-300)]">
                    Meat counter or butcher
                  </span>
                )}
              </h3>
              <p className="mt-1 text-sm text-[var(--clay-600)] dark:text-[var(--clay-300)]">{address}</p>
              <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
                {shop.phone && (
                  <a href={`tel:${shop.phone.replace(/\s/g, '')}`} className={LINK}>
                    {shop.phone}
                  </a>
                )}
                {shop.website && (
                  <a href={shop.website} rel="nofollow noopener" className={LINK}>
                    Website<span className="sr-only"> of {shop.name}</span>
                  </a>
                )}
                <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} rel="nofollow noopener" className={LINK}>
                  Map<span className="sr-only"> for {shop.name}</span>
                </a>
              </p>
              <p className="flex flex-wrap gap-x-4 text-sm">
                <Link href={claimPath(shop.slug)} prefetch={false} className={LINK}>
                  Claim this shop<span className="sr-only">: {shop.name}</span>
                </Link>
                <a href={`mailto:hello@joinjamii.com?subject=${mistake}`} className={LINK}>
                  Closed or wrong?<span className="sr-only"> Tell us about {shop.name}</span>
                </a>
              </p>
            </li>
          )
        })}
      </ul>
      <p className="mt-6 text-sm text-[var(--clay-600)] dark:text-[var(--clay-300)]">
        Most shop details from{' '}
        <a href="https://docs.overturemaps.org/attribution/" rel="noopener" className={LINK}>
          Overture Maps Foundation
        </a>
        , December 2026.
      </p>
    </section>
  )
}

/** Shown under the list, and on its own while a place has no shops yet. */
export function AddShop({ place, empty }: { place?: string; empty: boolean }) {
  return (
    <section className="mt-10 rounded-lg bg-[var(--sand)] p-6 dark:bg-[var(--clay-800)]">
      <h2 className="text-display text-xl font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
        {empty ? `No shops listed${place ? ` in ${place}` : ''} yet` : 'Do you run a shop?'}
      </h2>
      <p className="mt-2 max-w-2xl text-[var(--clay-600)] dark:text-[var(--clay-300)]">
        {empty ? 'If you run one, yours could be the first. ' : ''}
        Listing is free. Choose the category &ldquo;Shops &amp; Groceries&rdquo; and put the town or city in the
        location so people nearby can find you.
      </p>
      <Button asChild className="mt-4 bg-[var(--terracotta)] text-white hover:bg-[var(--terracotta-light)]">
        <Link href="/services/add">List your shop</Link>
      </Button>
      <p className="mt-4 text-[var(--clay-600)] dark:text-[var(--clay-300)]">
        Know a shop we&rsquo;ve missed?{' '}
        <Link href={`/services/african-shops/suggest${place ? `?town=${encodeURIComponent(place)}` : ''}`} className={LINK}>
          Suggest it
        </Link>
      </p>
    </section>
  )
}
