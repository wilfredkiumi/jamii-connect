'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import { Building2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { MARKETING_TOPICS, topicLabel } from '@/lib/business/config'

type Status = 'pending' | 'approved' | 'rejected' | 'suspended'

interface Business {
  profile_id: string
  company_name: string
  registration_number: string | null
  registration_country: string | null
  website: string
  domain: string
  work_email: string
  email_verified_at: string | null
  category: string
  description: string | null
  contact_name: string | null
  status: Status
  review_note: string | null
  submitted_at: string | null
  account_name: string | null
  account_email: string
  account_created_at: string
}

function websiteHref(website: string) {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`
}

/** Sponsored email to members opted in to a topic. Counts the audience first. */
function SponsoredSend({ business }: { business: Business }) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ topic: business.category, subject: '', body: '', cta_url: '', cta_label: 'Find out more' })
  const [count, setCount] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)

  const call = async (dry_run: boolean) => {
    setBusy(true)
    const res = await fetch('/api/admin/sponsored', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ business_id: business.profile_id, ...form, dry_run }),
    })
    setBusy(false)
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return toast.error(body.error || 'Failed')
    if (dry_run) setCount(body.recipients)
    else {
      toast.success(`Sent to ${body.delivered} of ${body.recipients} members`)
      setOpen(false)
      setCount(null)
    }
  }

  if (!open) return <Button size="sm" variant="outline" onClick={() => setOpen(true)}>Sponsored email</Button>

  return (
    <div className="w-full space-y-2 rounded-md border p-3">
      <select
        value={form.topic}
        onChange={(e) => { setForm({ ...form, topic: e.target.value }); setCount(null) }}
        className="w-full h-9 rounded-md border px-2 text-sm"
        aria-label="Topic"
      >
        {MARKETING_TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
      </select>
      <Input placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
      <Textarea placeholder="Message (blank line between paragraphs)" rows={5} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
      <div className="grid grid-cols-2 gap-2">
        <Input placeholder="https://link" value={form.cta_url} onChange={(e) => setForm({ ...form, cta_url: e.target.value })} />
        <Input placeholder="Button label" value={form.cta_label} onChange={(e) => setForm({ ...form, cta_label: e.target.value })} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => call(true)} disabled={busy}>Count audience</Button>
        {count !== null && (
          <>
            <span className="text-sm">{count} opted-in members</span>
            <Button size="sm" onClick={() => call(false)} disabled={busy || count === 0} className="bg-[var(--terracotta)] text-white">
              {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Send to {count}
            </Button>
          </>
        )}
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Close</Button>
      </div>
    </div>
  )
}

/** Approve, reject or suspend business accounts. Admins only. */
export default function AdminBusinessesPage() {
  const [status, setStatus] = useState<Status>('pending')
  const [items, setItems] = useState<Business[] | null>(null)
  const [forbidden, setForbidden] = useState(false)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setItems(null)
    const res = await fetch(`/api/admin/businesses?status=${status}`)
    if (res.status === 401 || res.status === 403) return setForbidden(true)
    setItems(res.ok ? (await res.json()).businesses : [])
  }, [status])

  useEffect(() => {
    load()
  }, [load])

  const decide = async (b: Business, decision: 'approve' | 'reject' | 'suspend') => {
    if (decision === 'reject' && !notes[b.profile_id]?.trim()) return toast.error('Add a note saying what needs to change')
    setBusyId(b.profile_id)
    const res = await fetch('/api/admin/businesses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile_id: b.profile_id, decision, note: notes[b.profile_id] || null }),
    })
    setBusyId(null)
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return toast.error(body.error || 'Failed')
    toast.success(`${b.company_name}: ${decision}d`)
    load()
  }

  if (forbidden) return <div className="mx-auto max-w-7xl px-6 py-10">Admins only.</div>

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl space-y-4">
      <h1 className="text-2xl font-semibold flex items-center gap-2"><Building2 className="h-6 w-6" /> Business accounts</h1>
      <div className="flex gap-2">
        {(['pending', 'approved', 'rejected', 'suspended'] as Status[]).map((s) => (
          <Button key={s} size="sm" variant={status === s ? 'default' : 'outline'} onClick={() => setStatus(s)}>
            {s[0].toUpperCase() + s.slice(1)}
          </Button>
        ))}
      </div>
      {!items && <p className="text-sm text-muted-foreground">Loading…</p>}
      {items?.length === 0 && <p className="text-sm text-muted-foreground">Nothing here.</p>}
      {items?.map((b) => (
        <Card key={b.profile_id}>
          <CardContent className="pt-6 space-y-2 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-lg font-semibold">{b.company_name}</p>
              {b.submitted_at && (
                <span className="text-xs text-muted-foreground">submitted {formatDistanceToNow(new Date(b.submitted_at), { addSuffix: true })}</span>
              )}
            </div>
            <p>
              <a href={websiteHref(b.website)} target="_blank" rel="noopener noreferrer nofollow" className="underline">{b.website}</a>
              {' · '}{topicLabel(b.category)}
            </p>
            <p>
              Work email: {b.work_email} {b.email_verified_at ? '✓ confirmed' : '(not confirmed)'}
            </p>
            <p>
              Registration: {b.registration_number || 'not given'}{b.registration_country ? `, ${b.registration_country}` : ''}
            </p>
            <p>
              Contact: {b.contact_name || '–'} · account{' '}
              <Link href={`/profile/${b.profile_id}`} className="underline">{b.account_name || b.account_email}</Link>, joined{' '}
              {formatDistanceToNow(new Date(b.account_created_at), { addSuffix: true })}
            </p>
            {b.description && <p className="whitespace-pre-wrap text-muted-foreground">{b.description}</p>}
            {b.review_note && <p className="text-xs">Note: {b.review_note}</p>}
            <Input
              placeholder="Note to the business (required to reject)"
              value={notes[b.profile_id] ?? ''}
              onChange={(e) => setNotes({ ...notes, [b.profile_id]: e.target.value })}
            />
            <div className="flex flex-wrap gap-2">
              {b.status !== 'approved' && (
                <Button size="sm" disabled={busyId === b.profile_id} onClick={() => decide(b, 'approve')} className="bg-green-700 text-white">Approve</Button>
              )}
              {b.status === 'pending' && (
                <Button size="sm" variant="outline" disabled={busyId === b.profile_id} onClick={() => decide(b, 'reject')}>Ask for changes</Button>
              )}
              {b.status === 'approved' && (
                <>
                  <Button size="sm" variant="outline" disabled={busyId === b.profile_id} onClick={() => decide(b, 'suspend')}>Suspend</Button>
                  <SponsoredSend business={b} />
                </>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
