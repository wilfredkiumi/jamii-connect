'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import { Loader2, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

interface Report {
  id: string
  content_type: 'post' | 'job' | 'event' | 'service' | 'forum_topic' | 'forum_post' | 'profile' | 'photo'
  content_id: string
  reason: string
  details: string | null
  status: 'open' | 'actioned' | 'dismissed'
  created_at: string
  report_count: number
  preview: string | null
}

const VIEW_URL: Partial<Record<Report['content_type'], (id: string) => string>> = {
  post: (id) => `/posts/${id}`,
  job: (id) => `/jobs/${id}`,
  event: (id) => `/events/${id}`,
  profile: (id) => `/profile/${id}`,
}

// The forum reply DELETE route only uses the reply id; the topic segment is ignored.
const DELETE_URL: Partial<Record<Report['content_type'], (id: string) => string>> = {
  post: (id) => `/api/posts/${id}`,
  job: (id) => `/api/jobs/${id}`,
  event: (id) => `/api/events/${id}`,
  service: (id) => `/api/services/${id}`,
  forum_topic: (id) => `/api/forums/topics/${id}`,
  forum_post: (id) => `/api/forums/topics/_/posts/${id}`,
  photo: (id) => `/api/photos/${id}`,
  // Takes down the profile photo only; the member keeps their account.
  profile: (id) => `/api/profiles/${id}/photo`,
}

/** Moderator queue. Only members with profiles.is_admin = TRUE can load it. */
export default function ModerationPage() {
  const [status, setStatus] = useState<'open' | 'actioned' | 'dismissed'>('open')
  const [reports, setReports] = useState<Report[] | null>(null)
  const [forbidden, setForbidden] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setReports(null)
    const res = await fetch(`/api/admin/reports?status=${status}`)
    if (res.status === 403 || res.status === 401) {
      setForbidden(true)
      return
    }
    setReports(res.ok ? await res.json() : [])
  }, [status])

  useEffect(() => {
    load()
  }, [load])

  const resolve = async (r: Report, next: 'actioned' | 'dismissed') => {
    const res = await fetch('/api/admin/reports', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: r.id, status: next }),
    })
    if (!res.ok) throw new Error('Could not update report')
  }

  const removeContent = async (r: Report) => {
    const url = DELETE_URL[r.content_type]
    if (!url) return
    setBusyId(r.id)
    try {
      const res = await fetch(url(r.content_id), { method: 'DELETE' })
      const body = await res.json().catch(() => null)
      // 404 means it is already gone; still close the report.
      if (!res.ok && res.status !== 404) throw new Error(body?.error || 'Could not remove content')
      await resolve(r, 'actioned')
      toast.success('Content removed')
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove content')
    } finally {
      setBusyId(null)
    }
  }

  const dismiss = async (r: Report) => {
    setBusyId(r.id)
    try {
      await resolve(r, 'dismissed')
      toast.success('Report dismissed')
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not dismiss report')
    } finally {
      setBusyId(null)
    }
  }

  if (forbidden) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <ShieldAlert className="h-10 w-10 mx-auto mb-4 text-[var(--clay-400)]" />
        <p className="text-[var(--clay-600)]">This page is for moderators only.</p>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-display text-3xl font-bold text-[var(--clay)]">Moderation</h1>
        <Link href="/admin/messages" className="text-sm text-[var(--terracotta)] hover:underline">
          Contact messages
        </Link>
      </div>
      <div className="flex gap-2 mb-6">
        {(['open', 'actioned', 'dismissed'] as const).map((s) => (
          <Button key={s} variant={status === s ? 'default' : 'outline'} size="sm" onClick={() => setStatus(s)}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </Button>
        ))}
      </div>

      {reports === null ? (
        <Loader2 className="h-6 w-6 animate-spin mx-auto text-[var(--clay-400)]" />
      ) : reports.length === 0 ? (
        <p className="text-[var(--clay-600)]">No {status} reports.</p>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => {
            const view = VIEW_URL[r.content_type]
            return (
              <Card key={r.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Badge variant="secondary">{r.content_type.replace('_', ' ')}</Badge>
                    <Badge className="bg-red-100 text-red-800">{r.reason}</Badge>
                    {r.report_count > 1 && (
                      <Badge variant="outline">{r.report_count} reports</Badge>
                    )}
                    <span className="text-[var(--clay-500)]">
                      {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  {r.content_type === 'photo' && r.preview ? (
                    <Image
                      src={r.preview}
                      alt="Reported photo"
                      width={240}
                      height={240}
                      className="h-60 w-60 rounded-lg object-contain bg-[var(--clay-100)]"
                    />
                  ) : (
                    <p className="text-[var(--clay-800)] whitespace-pre-wrap">
                      {r.preview ?? <em>Content already removed</em>}
                    </p>
                  )}
                  {r.details && (
                    <p className="text-sm text-[var(--clay-600)] border-l-2 pl-3">{r.details}</p>
                  )}
                  {status === 'open' && (
                    <div className="flex flex-wrap gap-2">
                      {view && (
                        <Button variant="outline" size="sm" asChild>
                          <Link href={view(r.content_id)} target="_blank">View</Link>
                        </Button>
                      )}
                      {DELETE_URL[r.content_type] && (
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={busyId === r.id}
                          onClick={() => removeContent(r)}
                        >
                          {r.content_type === 'profile' ? 'Remove profile photo' : 'Remove content'}
                        </Button>
                      )}
                      <Button variant="outline" size="sm" disabled={busyId === r.id} onClick={() => dismiss(r)}>
                        Dismiss
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
