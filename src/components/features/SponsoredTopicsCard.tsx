'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'

interface Topic {
  id: string
  label: string
}

/**
 * Opt-in to sponsored emails from verified businesses, per topic. Off unless
 * the member turns a topic on; their address is never shared.
 */
export default function SponsoredTopicsCard() {
  const [available, setAvailable] = useState<Topic[]>([])
  const [topics, setTopics] = useState<string[] | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/me/marketing')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return
        setAvailable(d.available)
        setTopics(d.topics)
      })
      .catch(() => {})
  }, [])

  if (!topics) return null

  const toggle = async (id: string, on: boolean) => {
    const next = on ? [...topics, id] : topics.filter((t) => t !== id)
    setSaving(true)
    const res = await fetch('/api/me/marketing', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topics: next }),
    })
    setSaving(false)
    if (!res.ok) return toast.error('Couldn’t save')
    setTopics((await res.json()).topics)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Offers from businesses</CardTitle>
        <p className="text-sm text-muted-foreground">
          Occasional emails from verified businesses serving the diaspora, only on the topics you pick. We send them; your
          email address is never shared. Off unless you turn a topic on.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {available.map((t) => (
          <div key={t.id} className="flex items-center justify-between gap-4">
            <p className="text-sm">{t.label}</p>
            <Switch
              aria-label={`Sponsored emails about ${t.label}`}
              checked={topics.includes(t.id)}
              disabled={saving}
              onCheckedChange={(checked) => toggle(t.id, checked)}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
