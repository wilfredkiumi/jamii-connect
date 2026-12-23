'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import { Loader2, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface ContactMessage {
  id: string
  name: string
  email: string
  subject: string | null
  message: string
  created_at: string
}

/** Contact form inbox for moderators. */
export default function ContactInboxPage() {
  const [handled, setHandled] = useState(false)
  const [messages, setMessages] = useState<ContactMessage[] | null>(null)
  const [forbidden, setForbidden] = useState(false)

  const load = useCallback(async () => {
    setMessages(null)
    const res = await fetch(`/api/admin/contact?handled=${handled}`)
    if (res.status === 401 || res.status === 403) {
      setForbidden(true)
      return
    }
    setMessages(res.ok ? await res.json() : [])
  }, [handled])

  useEffect(() => {
    load()
  }, [load])

  const markHandled = async (id: string) => {
    const res = await fetch('/api/admin/contact', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (res.ok) {
      toast.success('Marked as handled')
      load()
    } else {
      toast.error('Could not update message')
    }
  }

  if (forbidden) {
    return <p className="container mx-auto px-4 py-16 text-center">This page is for moderators only.</p>
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-display text-3xl font-bold text-[var(--clay)]">Contact messages</h1>
        <Link href="/admin/reports" className="text-sm text-[var(--terracotta)] hover:underline">
          Reports queue
        </Link>
      </div>
      <div className="flex gap-2 mb-6">
        <Button variant={!handled ? 'default' : 'outline'} size="sm" onClick={() => setHandled(false)}>
          New
        </Button>
        <Button variant={handled ? 'default' : 'outline'} size="sm" onClick={() => setHandled(true)}>
          Handled
        </Button>
      </div>
      {messages === null ? (
        <Loader2 className="h-6 w-6 animate-spin mx-auto text-[var(--clay-400)]" />
      ) : messages.length === 0 ? (
        <p className="text-[var(--clay-600)]">No messages.</p>
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <Card key={m.id}>
              <CardContent className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{m.subject || '(no subject)'}</p>
                  <span className="text-sm text-[var(--clay-500)]">
                    {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-sm text-[var(--clay-600)]">
                  {m.name} · {m.email}
                </p>
                <p className="whitespace-pre-wrap text-[var(--clay-800)]">{m.message}</p>
                <div className="flex gap-2 pt-1">
                  <Button variant="outline" size="sm" asChild>
                    <a href={`mailto:${m.email}?subject=${encodeURIComponent('Re: ' + (m.subject || 'Your message'))}`}>
                      <Mail className="h-4 w-4 mr-2" />
                      Reply
                    </a>
                  </Button>
                  {!handled && (
                    <Button size="sm" onClick={() => markHandled(m.id)}>
                      Mark handled
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
