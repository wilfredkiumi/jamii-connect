import Link from 'next/link'
import { MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { ShopPick } from '@/lib/shop-picks'
import type { ServiceWithProvider } from '@/types/database'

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
export function ShopPicks({ picks }: { picks: ShopPick[] }) {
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
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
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
    </section>
  )
}
