import { Building2 } from 'lucide-react'

/**
 * Marks anything from an approved business account, so members always know
 * when a company (not a fellow member) is speaking.
 */
export default function BusinessBadge({ accountType, className = '' }: { accountType?: string | null; className?: string }) {
  if (accountType !== 'business') return null
  return (
    <span
      title="A verified business account"
      className={`inline-flex items-center gap-1 rounded-full border border-[var(--gold)] bg-[var(--clay-50)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--clay-700)] align-middle ${className}`}
    >
      <Building2 className="h-3 w-3" /> Business
    </span>
  )
}
