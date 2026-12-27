import Link from 'next/link'

export interface Crumb {
  label: string
  href: string
}

/** The trail to this page. The last item is the page itself. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumbs" className="mb-6">
      <ol className="flex flex-wrap items-center gap-2 text-sm">
        {items.map((item, i) => {
          const current = i === items.length - 1
          return (
            <li
              key={item.href}
              className={`flex items-center gap-2 ${i > 0 ? "before:text-[var(--clay-500)] before:content-['/'/'']" : ''}`}
            >
              <Link
                href={item.href}
                aria-current={current ? 'page' : undefined}
                className={
                  current
                    ? 'font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]'
                    : 'text-[var(--clay-600)] underline underline-offset-4 hover:text-[var(--terracotta)] dark:text-[var(--clay-300)]'
                }
              >
                {item.label}
              </Link>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
