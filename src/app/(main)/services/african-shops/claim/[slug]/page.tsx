import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/features/Breadcrumbs'
import { ClaimShopForm } from '@/components/features/ClaimShopForm'
import { getDirectoryShop } from '@/lib/db/shops'
import { getShopDirectory } from '@/lib/directory'
import { allShopCities, shopAddress } from '@/lib/shops'

export const dynamic = 'force-dynamic'

interface ClaimPageProps {
  params: Promise<{ slug: string }>
}

export const metadata: Metadata = {
  title: 'Claim your shop — Join Jamii',
  robots: { index: false, follow: true },
}

export default async function ClaimShopPage({ params }: ClaimPageProps) {
  const shop = await getDirectoryShop((await params).slug)
  if (!shop) notFound()
  const { directory } = await getShopDirectory()
  const city = allShopCities([...directory, shop]).find((c) => c.name === shop.city && c.country === shop.country)!
  const cityPath = `/services/african-shops/${city.slug}`

  return (
    <div className="container mx-auto max-w-2xl px-4 py-12">
      <Breadcrumbs
        items={[
          { label: 'African shops', href: '/services/african-shops' },
          { label: shop.city, href: cityPath },
          { label: 'Claim', href: `/services/african-shops/claim/${shop.slug}` },
        ]}
      />
      <h1 className="text-display text-3xl font-bold text-[var(--clay)] md:text-4xl dark:text-[var(--clay-50)]">
        Claim {shop.name}
      </h1>
      <p className="mt-2 text-[var(--clay-600)] dark:text-[var(--clay-300)]">{shopAddress(shop)}</p>
      <p className="mt-6 text-lg text-[var(--clay-600)] dark:text-[var(--clay-300)]">
        If you run this shop, claim it for free. You can then correct the details, say what you sell and keep it up to
        date. We check every claim first, usually by calling the shop.
      </p>
      <ClaimShopForm slug={shop.slug} shopName={shop.name} claimed={shop.status === 'claimed'} />
    </div>
  )
}
