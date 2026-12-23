import Link from 'next/link'
import { communities } from '@/lib/communities-data'
import { PageHeader } from '@/components/layout/PageHeader'
import { CountryFlag } from '@/components/ui/country-flag'

export const metadata = {
  title: 'Communities — Join Jamii',
  description:
    'Browse and join the African & Caribbean diaspora communities on Join Jamii.',
}

export default function CommunitiesPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:py-16">
      <PageHeader
        title="Diaspora communities"
        description={
          <>
            Each community has its own page with members, events, jobs and services. Don&rsquo;t see
            yours?{' '}
            <Link href="/contact" className="text-white underline underline-offset-4">
              Let us know
            </Link>
            .
          </>
        }
      />

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {communities.map((c) => (
          <li key={c.slug}>
            <Link href={`/communities/${c.slug}`} className="group block h-full rounded-xl bg-[var(--sand)] p-6 transition-colors hover:bg-[var(--brown)]">
              <h2 className="text-display flex items-center gap-3 text-2xl text-[var(--clay)] transition-colors group-hover:text-white">
                <CountryFlag country={c.heritage[0]} className="h-4 w-6 rounded-[3px]" />
                {c.name}
              </h2>
              <p className="mt-2 leading-relaxed text-[var(--clay-700)] transition-colors group-hover:text-[var(--clay-200)]">{c.blurb}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
