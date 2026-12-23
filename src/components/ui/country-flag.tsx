import { getCountryFlag } from '@/lib/country-flag'
import { cn } from '@/lib/utils'

const REGIONAL_INDICATOR_A = 0x1f1e6

/** Turns a flag emoji into its ISO code ("🇰🇪" → "KE"), or null when it isn't a country flag. */
export function flagCode(emoji: string): string | null {
  const letters = [...emoji].map((c) => (c.codePointAt(0) ?? 0) - REGIONAL_INDICATOR_A)
  if (letters.length !== 2 || letters.some((n) => n < 0 || n > 25)) return null
  return String.fromCharCode(...letters.map((n) => n + 65))
}

/**
 * A country's flag as a small image. Windows shows flag emoji as plain letters,
 * so the site draws its own (public/flags, MIT, from country-flag-icons).
 * Renders nothing for a country we have no flag for.
 */
export function CountryFlag({ country, className }: { country?: string | null; className?: string }) {
  const code = country ? flagCode(getCountryFlag(country)) : null
  if (!code) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/flags/${code}.svg`}
      alt=""
      width={18}
      height={12}
      loading="lazy"
      className={cn(
        'inline-block h-3 w-[18px] shrink-0 rounded-[2px] align-[-1px] ring-1 ring-black/10',
        className
      )}
    />
  )
}

/** "🇰🇪 Kenya, 🇺🇬 Uganda" with drawn flags. */
export function CountryList({ countries }: { countries: readonly string[] }) {
  return countries.map((c, i) => (
    <span key={c} className="whitespace-nowrap">
      <CountryFlag country={c} /> {c}
      {i < countries.length - 1 && ', '}
    </span>
  ))
}
