import type { ReactNode } from 'react'

/** Title block for list pages: what this is, one line on it, and the counts as plain text. */
export function PageHeader({
  title,
  description,
  facts = [],
}: {
  title: string
  description: ReactNode
  /** Short facts such as "12 jobs". Leave empty until there is something to count. */
  facts?: string[]
}) {
  return (
    <header className="mb-8">
      <h1 className="text-display text-3xl text-foreground md:text-4xl">{title}</h1>
      <p className="mt-3 max-w-2xl text-lg text-[var(--clay-600)]">{description}</p>
      {facts.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums text-[var(--clay-500)]">
          {facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}
    </header>
  )
}
