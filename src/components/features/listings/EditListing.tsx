'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useViewer } from '@/hooks/use-viewer'

const PATHS = { job: 'jobs', event: 'events', service: 'services' } as const
const OWNER_FIELD = { job: 'posted_by', event: 'created_by', service: 'provider_id' } as const

interface Props<T> {
  kind: keyof typeof PATHS
  id: string
  children: (record: T) => ReactNode
}

/** Loads one of the member's listings and renders the edit form only for its owner. */
export function EditListing<T extends Record<string, unknown>>({ kind, id, children }: Props<T>) {
  const viewer = useViewer()
  const [record, setRecord] = useState<T | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading')

  useEffect(() => {
    let alive = true
    fetch(`/api/${PATHS[kind]}/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive) return
        setRecord(data)
        setState(data ? 'ready' : 'missing')
      })
      .catch(() => alive && setState('missing'))
    return () => {
      alive = false
    }
  }, [kind, id])

  if (state === 'loading' || (state === 'ready' && !viewer)) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl animate-pulse space-y-4">
        <div className="h-8 bg-[var(--clay-200)] rounded w-1/3" />
        <div className="h-96 bg-[var(--clay-200)] rounded" />
      </div>
    )
  }

  const owns = record && viewer && record[OWNER_FIELD[kind]] === viewer.id
  if (!record || !owns) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-xl text-center space-y-4">
        <h1 className="text-display text-2xl font-bold text-[var(--clay)]">
          {record ? 'You can only edit your own listings' : 'Listing not found'}
        </h1>
        <Button asChild>
          <Link href="/my-listings">Go to my listings</Link>
        </Button>
      </div>
    )
  }

  return <>{children(record)}</>
}
