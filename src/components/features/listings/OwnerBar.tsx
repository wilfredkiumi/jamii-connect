'use client'

import Link from 'next/link'
import { format } from 'date-fns'
import { LayoutList, Pencil, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PromoteButton } from './PromoteButton'
import { isFeaturedNow, promotionSummary, type ListingKind } from '@/lib/promotions'

const PATHS = { job: 'jobs', event: 'events', service: 'services' } as const

interface Props {
  kind: ListingKind
  id: string
  title: string
  featuredUntil: string | null | undefined
  startsAt?: string | null
  /** Shown first, e.g. "This job is closed". */
  notice?: string | null
  blockedReason?: string | null
}

/** Strip at the top of a listing page that only its owner sees: edit, promote, manage. */
export function OwnerBar({ kind, id, title, featuredUntil, startsAt, notice, blockedReason }: Props) {
  const featured = isFeaturedNow(featuredUntil)
  return (
    <div className="mb-6 rounded-lg border border-[var(--terracotta)]/30 bg-[var(--clay-50)] p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
      <div className="text-sm text-[var(--clay-600)] space-y-0.5">
        <p className="font-semibold text-[var(--clay)]">This is your listing</p>
        {notice && <p>{notice}</p>}
        {featured ? (
          <p className="flex items-center gap-1">
            <TrendingUp className="h-4 w-4 text-[var(--terracotta)]" />
            Featured until {format(new Date(featuredUntil as string), 'd MMM yyyy, HH:mm')}
          </p>
        ) : (
          !blockedReason && <p>Promote it to the top for {promotionSummary(kind)}.</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <PromoteButton
          kind={kind}
          id={id}
          title={title}
          featuredUntil={featuredUntil}
          startsAt={startsAt}
          blockedReason={blockedReason}
        />
        <Button asChild size="sm" variant="outline">
          <Link href={`/${PATHS[kind]}/${id}/edit`}>
            <Pencil className="h-4 w-4 mr-1.5" />
            Edit
          </Link>
        </Button>
        <Button asChild size="sm" variant="ghost">
          <Link href={`/my-listings?tab=${PATHS[kind]}`}>
            <LayoutList className="h-4 w-4 mr-1.5" />
            My listings
          </Link>
        </Button>
      </div>
    </div>
  )
}
