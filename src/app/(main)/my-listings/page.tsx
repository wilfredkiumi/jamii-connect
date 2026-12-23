'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { format, formatDistanceToNow } from 'date-fns'
import {
  Briefcase,
  CalendarDays,
  Eye,
  Loader2,
  Pause,
  Pencil,
  Play,
  Plus,
  Store,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PromoteButton } from '@/components/features/listings/PromoteButton'
import { deleteListing, listMyListings, updateListing } from '@/lib/api/client'
import { isFeaturedNow, promotionSummary, type ListingKind } from '@/lib/promotions'
import type { MyListings } from '@/lib/db/listings'
import type { Event, Job, Service } from '@/types/database'

type Tab = 'jobs' | 'events' | 'services'
const TABS: Tab[] = ['jobs', 'events', 'services']

const fmtDate = (iso: string) => format(new Date(iso), 'd MMM yyyy')

function FeaturedBadge({ until }: { until: string | null }) {
  if (!isFeaturedNow(until)) return null
  return (
    <Badge className="bg-[var(--terracotta)] text-white gap-1">
      <TrendingUp className="h-3 w-3" />
      Featured until {fmtDate(until as string)}
    </Badge>
  )
}

function StatusBadge({ tone, children }: { tone: 'live' | 'off' | 'past'; children: ReactNode }) {
  const cls =
    tone === 'live'
      ? 'bg-[var(--forest)]/10 text-[var(--forest)]'
      : tone === 'past'
        ? 'bg-[var(--clay-100)] text-[var(--clay-600)]'
        : 'bg-amber-100 text-amber-800'
  return <Badge className={cls}>{children}</Badge>
}

interface RowProps {
  kind: ListingKind
  id: string
  title: string
  href: string
  editHref: string
  meta: ReactNode
  badges: ReactNode
  stats?: ReactNode
  toggle?: { label: string; icon: ReactNode; onClick: () => void }
  promote: ReactNode
  onDelete: () => void
  busy: boolean
}

function ListingRow({ title, href, editHref, meta, badges, stats, toggle, promote, onDelete, busy }: RowProps) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <Link
              href={href}
              className="text-lg font-semibold text-[var(--clay)] hover:text-[var(--terracotta)] break-words"
            >
              {title}
            </Link>
            <p className="text-sm text-[var(--clay-500)]">{meta}</p>
            <div className="flex flex-wrap gap-2">{badges}</div>
            {stats && <p className="text-sm text-[var(--clay-600)] flex flex-wrap gap-4">{stats}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2 md:justify-end md:max-w-[22rem]">
            {promote}
            <Button asChild size="sm" variant="outline">
              <Link href={editHref}>
                <Pencil className="h-4 w-4 mr-1.5" />
                Edit
              </Link>
            </Button>
            {toggle && (
              <Button size="sm" variant="outline" onClick={toggle.onClick} disabled={busy}>
                {toggle.icon}
                {toggle.label}
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="text-red-600 hover:text-red-700"
              onClick={onDelete}
              disabled={busy}
              aria-label={`Delete ${title}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function EmptyState({ icon, text, cta, href }: { icon: ReactNode; text: string; cta: string; href: string }) {
  return (
    <Card className="text-center py-12">
      <CardContent className="space-y-4">
        <div className="mx-auto w-fit text-[var(--clay-500)]">{icon}</div>
        <p className="text-[var(--clay-600)]">{text}</p>
        <Button asChild className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-dark)] text-white">
          <Link href={href}>
            <Plus className="h-4 w-4 mr-1.5" />
            {cta}
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}

export default function MyListingsPage() {
  const [data, setData] = useState<MyListings | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('jobs')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<{ kind: ListingKind; id: string; title: string } | null>(null)

  const load = useCallback(async () => {
    const { data, error } = await listMyListings<MyListings>()
    if (error) toast.error(error.message)
    else setData(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    const params = new URLSearchParams(window.location.search)
    const t = params.get('tab') as Tab | null
    if (t && TABS.includes(t)) setTab(t)
    const checkout = params.get('checkout')
    if (checkout === 'featured') {
      toast.success('Payment received. Your listing is now featured.')
      // Stripe confirms the payment to us a moment after the redirect.
      setTimeout(load, 4000)
    } else if (checkout === 'cancelled') {
      toast.info('Checkout cancelled. You have not been charged.')
    }
    if (checkout) {
      params.delete('checkout')
      params.delete('listing')
      const qs = params.toString()
      window.history.replaceState({}, '', `/my-listings${qs ? `?${qs}` : ''}`)
    }
  }, [load])

  // Pick the first tab with something in it when no tab was asked for.
  useEffect(() => {
    if (!data || new URLSearchParams(window.location.search).get('tab')) return
    const first = TABS.find((t) => data[t].length > 0)
    if (first) setTab(first)
  }, [data])

  const toggle = async (kind: 'job' | 'service', id: string, active: boolean) => {
    setBusyId(id)
    const { error } = await updateListing(kind, id, { is_active: active })
    setBusyId(null)
    if (error) {
      toast.error(error.message)
      return
    }
    toast.success(
      kind === 'job' ? (active ? 'Job reopened' : 'Job closed') : active ? 'Listing is live again' : 'Listing paused'
    )
    load()
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setBusyId(toDelete.id)
    const { error } = await deleteListing(toDelete.kind, toDelete.id)
    setBusyId(null)
    if (error) {
      toast.error(error.message)
      return
    }
    toast.success('Deleted')
    setToDelete(null)
    load()
  }

  const now = new Date()

  const jobRow = (j: Job) => {
    const expired = j.expires_at !== null && new Date(j.expires_at) < now
    const blocked = !j.is_active ? 'Reopen the job to promote it' : expired ? 'The deadline has passed' : null
    return (
      <ListingRow
        key={j.id}
        kind="job"
        id={j.id}
        title={j.title}
        href={`/jobs/${j.id}`}
        editHref={`/jobs/${j.id}/edit`}
        meta={`${j.company} · ${j.location} · posted ${formatDistanceToNow(new Date(j.created_at))} ago`}
        badges={
          <>
            {j.is_active && !expired ? (
              <StatusBadge tone="live">Live</StatusBadge>
            ) : (
              <StatusBadge tone="off">{expired ? 'Deadline passed' : 'Closed'}</StatusBadge>
            )}
            <FeaturedBadge until={j.featured_until} />
          </>
        }
        stats={
          <span className="flex items-center gap-1">
            <Eye className="h-4 w-4" />
            {j.views_count} views
          </span>
        }
        toggle={
          j.is_active
            ? { label: 'Close', icon: <Pause className="h-4 w-4 mr-1.5" />, onClick: () => toggle('job', j.id, false) }
            : { label: 'Reopen', icon: <Play className="h-4 w-4 mr-1.5" />, onClick: () => toggle('job', j.id, true) }
        }
        promote={
          <PromoteButton kind="job" id={j.id} title={j.title} featuredUntil={j.featured_until} blockedReason={blocked} />
        }
        onDelete={() => setToDelete({ kind: 'job', id: j.id, title: j.title })}
        busy={busyId === j.id}
      />
    )
  }

  const eventRow = (e: Event) => {
    const past = new Date(e.start_date) < now
    const tooLate = new Date(e.start_date).getTime() - now.getTime() < 86_400_000
    return (
      <ListingRow
        key={e.id}
        kind="event"
        id={e.id}
        title={e.title}
        href={`/events/${e.id}`}
        editHref={`/events/${e.id}/edit`}
        meta={`${format(new Date(e.start_date), 'EEE d MMM yyyy, HH:mm')} · ${e.is_virtual ? 'Online' : e.location || 'Location to be confirmed'}`}
        badges={
          <>
            {past ? <StatusBadge tone="past">Finished</StatusBadge> : <StatusBadge tone="live">Upcoming</StatusBadge>}
            <FeaturedBadge until={e.featured_until} />
          </>
        }
        stats={
          <span className="flex items-center gap-1">
            <Users className="h-4 w-4" />
            {e.current_attendees} going{e.max_attendees ? ` of ${e.max_attendees}` : ''}
          </span>
        }
        promote={
          <PromoteButton
            kind="event"
            id={e.id}
            title={e.title}
            featuredUntil={e.featured_until}
            startsAt={e.start_date}
            blockedReason={past ? 'This event has finished' : tooLate ? 'Starts within a day: too late to promote' : null}
          />
        }
        onDelete={() => setToDelete({ kind: 'event', id: e.id, title: e.title })}
        busy={busyId === e.id}
      />
    )
  }

  const serviceRow = (s: Service) => (
    <ListingRow
      key={s.id}
      kind="service"
      id={s.id}
      title={s.service_name}
      href={`/services/${s.id}`}
      editHref={`/services/${s.id}/edit`}
      meta={`${s.category}${s.location ? ` · ${s.location}` : ''} · listed ${formatDistanceToNow(new Date(s.created_at))} ago`}
      badges={
        <>
          {s.is_active ? <StatusBadge tone="live">Live</StatusBadge> : <StatusBadge tone="off">Paused</StatusBadge>}
          <FeaturedBadge until={s.featured_until} />
        </>
      }
      toggle={
        s.is_active
          ? { label: 'Pause', icon: <Pause className="h-4 w-4 mr-1.5" />, onClick: () => toggle('service', s.id, false) }
          : { label: 'Resume', icon: <Play className="h-4 w-4 mr-1.5" />, onClick: () => toggle('service', s.id, true) }
      }
      promote={
        <PromoteButton
          kind="service"
          id={s.id}
          title={s.service_name}
          featuredUntil={s.featured_until}
          blockedReason={s.is_active ? null : 'Resume the listing to promote it'}
        />
      }
      onDelete={() => setToDelete({ kind: 'service', id: s.id, title: s.service_name })}
      busy={busyId === s.id}
    />
  )

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-display text-3xl text-[var(--clay)]">My listings</h1>
          <p className="text-[var(--clay-600)] mt-1">
            Edit, close and promote the jobs, events and services you have posted.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/jobs/post">
              <Plus className="h-4 w-4 mr-1" />
              Job
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/events/create">
              <Plus className="h-4 w-4 mr-1" />
              Event
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/services/add">
              <Plus className="h-4 w-4 mr-1" />
              Service
            </Link>
          </Button>
        </div>
      </div>

      <Card className="mb-6 border-[var(--terracotta)]/30 bg-[var(--clay-50)]">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <TrendingUp className="h-5 w-5 text-[var(--terracotta)] shrink-0" />
          <p className="text-sm text-[var(--clay-600)]">
            <strong className="text-[var(--clay)]">Promote to reach more people.</strong> Featured listings sit at
            the top with a badge. Jobs {promotionSummary('job')}, events {promotionSummary('event')} (ends when the
            event starts), services {promotionSummary('service')}. One-off payments through Stripe.
          </p>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 bg-[var(--clay-200)] rounded-lg" />
          ))}
        </div>
      ) : !data ? (
        <p className="text-[var(--clay-600)]">Could not load your listings. Refresh to try again.</p>
      ) : (
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
          <TabsList className="mb-4">
            <TabsTrigger value="jobs">Jobs ({data.jobs.length})</TabsTrigger>
            <TabsTrigger value="events">Events ({data.events.length})</TabsTrigger>
            <TabsTrigger value="services">Services ({data.services.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="jobs" className="space-y-4">
            {data.jobs.length ? (
              data.jobs.map(jobRow)
            ) : (
              <EmptyState
                icon={<Briefcase className="h-10 w-10" />}
                text="You have not posted any jobs yet."
                cta="Post a job"
                href="/jobs/post"
              />
            )}
          </TabsContent>
          <TabsContent value="events" className="space-y-4">
            {data.events.length ? (
              data.events.map(eventRow)
            ) : (
              <EmptyState
                icon={<CalendarDays className="h-10 w-10" />}
                text="You have not created any events yet."
                cta="Create an event"
                href="/events/create"
              />
            )}
          </TabsContent>
          <TabsContent value="services" className="space-y-4">
            {data.services.length ? (
              data.services.map(serviceRow)
            ) : (
              <EmptyState
                icon={<Store className="h-10 w-10" />}
                text="You have not listed any services yet."
                cta="List a service"
                href="/services/add"
              />
            )}
          </TabsContent>
        </Tabs>
      )}

      <Dialog open={Boolean(toDelete)} onOpenChange={(o) => !busyId && !o && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete &ldquo;{toDelete?.title}&rdquo;?</DialogTitle>
            <DialogDescription>
              This cannot be undone, and any promotion time left is lost.
              {toDelete?.kind !== 'event' ? ' To take it down for now, close or pause it instead.' : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)} disabled={Boolean(busyId)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={Boolean(busyId)}>
              {busyId ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
