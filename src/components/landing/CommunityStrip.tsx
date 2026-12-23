import Link from 'next/link'
import { communities } from '@/lib/communities-data'
import { CountryFlag } from '@/components/ui/country-flag'

/** Every community, A to Z so no country is put first. */
export default function CommunityStrip() {
  const ordered = [...communities].sort((a, b) => a.name.localeCompare(b.name))
  return (
    <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">
      {ordered.map((c) => (
        <li key={c.slug} className="border-t border-[var(--clay-200)]">
          <Link
            href={`/communities/${c.slug}`}
            className="flex h-14 items-center gap-3 text-[var(--clay)] transition-colors hover:text-[var(--terracotta)] sm:text-lg"
          >
            <CountryFlag country={c.heritage[0]} className="h-4 w-6 rounded-[3px]" />
            {c.name}
          </Link>
        </li>
      ))}
    </ul>
  )
}
