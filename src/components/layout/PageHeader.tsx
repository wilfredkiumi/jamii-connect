import type { ReactNode } from 'react'
import { StrandBand } from '@/components/brand/Strands'
import { surfaces, type Surface } from '@/lib/surfaces'
import { cn } from '@/lib/utils'

/** Coloured title panel at the top of a page: what this is, one line on it, counts and actions. */
export function PageHeader({
  title,
  description,
  facts = [],
  tone = 'brown',
  children,
}: {
  title: ReactNode
  description?: ReactNode
  /** Short facts such as "12 jobs". Leave empty until there is something to count. */
  facts?: string[]
  tone?: Surface
  /** Buttons or other content under the text. */
  children?: ReactNode
}) {
  return (
    <header className={cn('mb-8 overflow-hidden rounded-2xl', surfaces[tone])}>
      <div className="px-6 py-8 sm:px-10 sm:py-10">
        <h1 className="text-display text-3xl sm:text-5xl">{title}</h1>
        {description && (
          <p className="mt-4 max-w-2xl text-lg leading-relaxed">{description}</p>
        )}
        {facts.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums">
            {facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        )}
        {children && <div className="mt-6">{children}</div>}
      </div>
      <StrandBand />
    </header>
  )
}

/** Outline button colours for use on brown or clay. */
export const onDarkButton =
  'border border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white'
