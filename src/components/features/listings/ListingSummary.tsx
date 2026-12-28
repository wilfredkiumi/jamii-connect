import Link from 'next/link'

/*
 * Plain server-rendered listings. The interactive pages load their data in the
 * browser, so without these, anything that doesn't run JavaScript (most AI
 * crawlers, link previews) sees an empty page.
 */

interface ListProps {
  title: string
  intro: string
  empty: string
  more?: { href: string; label: string }
  items: { href: string; title: string; facts: string[]; description: string }[]
}

export function ListingList({ title, intro, empty, more, items }: ListProps) {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center space-y-4 mb-8">
        <h1 className="text-display text-3xl md:text-4xl font-bold text-[var(--clay)]">{title}</h1>
        <p className="text-[var(--clay-600)] text-lg max-w-2xl mx-auto">{intro}</p>
        {more && (
          <p>
            <Link href={more.href} className="text-[var(--terracotta)] underline underline-offset-4">
              {more.label}
            </Link>
          </p>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-center text-[var(--clay-600)]">{empty}</p>
      ) : (
        <ul className="mx-auto max-w-3xl divide-y divide-[var(--clay-200)]">
          {items.map((item) => (
            <li key={item.href} className="py-5">
              <h2 className="text-lg font-semibold">
                <Link href={item.href} className="text-[var(--terracotta)]">{item.title}</Link>
              </h2>
              <p className="text-sm text-[var(--clay-500)]">{item.facts.join(' · ')}</p>
              <p className="mt-1 text-[var(--clay-600)]">{item.description}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface SummaryProps {
  title: string
  facts: string[]
  description: string
  lists?: { title: string; items: string[] | null }[]
}

export function ListingSummary({ title, facts, description, lists = [] }: SummaryProps) {
  return (
    <article className="container mx-auto max-w-4xl px-4 py-8 space-y-6">
      <h1 className="text-display text-2xl md:text-3xl font-bold text-[var(--clay)]">{title}</h1>
      <p className="text-[var(--clay-500)]">{facts.join(' · ')}</p>
      <p className="whitespace-pre-wrap text-[var(--clay-700)]">{description}</p>
      {lists.map(({ title: heading, items }) =>
        items?.length ? (
          <section key={heading}>
            <h2 className="font-semibold text-[var(--clay)]">{heading}</h2>
            <ul className="list-disc pl-5 text-[var(--clay-700)]">
              {items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
          </section>
        ) : null
      )}
    </article>
  )
}
