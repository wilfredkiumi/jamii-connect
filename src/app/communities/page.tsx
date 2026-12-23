import Link from 'next/link'
import { communities } from '@/lib/communities-data'
import { CountryFlag } from '@/components/ui/country-flag'

export const metadata = {
  title: 'Communities — Join Jamii',
  description:
    'Browse and join the African & Caribbean diaspora communities on Join Jamii.',
}

export default function CommunitiesPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:py-16">
      <header className="mb-10">
        <h1 className="text-display text-4xl text-[var(--clay)] sm:text-5xl">Diaspora communities</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--clay-600)]">
          Each community has its own page with members, events, jobs and services. Don&rsquo;t see
          yours?{' '}
          <Link href="/contact" className="text-[var(--terracotta)] underline underline-offset-4">
            Let us know
          </Link>
          .
        </p>
      </header>

      <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {communities.map((c) => (
          <li key={c.slug} className="border-t border-[var(--clay-200)]">
            <Link href={`/communities/${c.slug}`} className="group block py-6">
              <h2 className="text-display flex items-center gap-3 text-2xl text-[var(--clay)] transition-colors group-hover:text-[var(--terracotta)]">
                <CountryFlag country={c.heritage[0]} className="h-4 w-6 rounded-[3px]" />
                {c.name}
              </h2>
              <p className="mt-2 leading-relaxed text-[var(--clay-600)]">{c.blurb}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
