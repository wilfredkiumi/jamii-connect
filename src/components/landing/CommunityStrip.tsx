import Link from 'next/link'
import { communities } from '@/lib/communities-data'
import { CountryFlag } from '@/components/ui/country-flag'

/** Every community, A to Z so no country is put first. */
export default function CommunityStrip() {
  const ordered = [...communities].sort((a, b) => a.name.localeCompare(b.name))
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
      {ordered.map((c) => (
        <li key={c.slug}>
          <Link
            href={`/communities/${c.slug}`}
            className="flex h-16 items-center gap-3 rounded-xl bg-[var(--sand)] px-4 font-medium text-[var(--clay)] transition-colors hover:bg-[var(--brown)] hover:text-white sm:text-lg"
          >
            <CountryFlag country={c.heritage[0]} className="h-4 w-6 rounded-[3px]" />
            {c.name}
          </Link>
        </li>
      ))}
    </ul>
  )
}
