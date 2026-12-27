import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/features/Breadcrumbs'
import { SuggestShopForm } from '@/components/features/SuggestShopForm'
import { getShopDirectory } from '@/lib/directory'
import { allShopCities } from '@/lib/shops'

export const dynamic = 'force-dynamic'

const PATH = '/services/african-shops'

export const metadata: Metadata = {
  title: 'Suggest a shop — Join Jamii',
  description: 'Tell us about an African or Caribbean food shop that’s missing from our list.',
  alternates: { canonical: `${PATH}/suggest` },
}

interface SuggestPageProps {
  searchParams: Promise<{ town?: string | string[] }>
}

export default async function SuggestShopPage({ searchParams }: SuggestPageProps) {
  const { town } = await searchParams
  const { directory } = await getShopDirectory()
  // Only a town we know fills the form in, so a link can't put its own words here.
  const city = allShopCities(directory).find((c) => c.name === town)

  return (
    <div className="container mx-auto max-w-2xl px-4 py-12">
      <Breadcrumbs
        items={[
          { label: 'African shops', href: PATH },
          { label: 'Suggest a shop', href: `${PATH}/suggest` },
        ]}
      />
      <h1 className="text-display text-3xl font-bold text-[var(--clay)] md:text-4xl dark:text-[var(--clay-50)]">
        Suggest a shop
      </h1>
      <p className="mt-4 text-lg text-[var(--clay-600)] dark:text-[var(--clay-300)]">
        Know a shop or butcher that sells African or Caribbean food? Tell us where it is and we&rsquo;ll check it before
        it goes on the list.
      </p>
      <SuggestShopForm town={city?.name} country={city?.country ?? 'United Kingdom'} />
    </div>
  )
}
