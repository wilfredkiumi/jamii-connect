'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'

/** News and offers from Join Jamii itself. Off unless the member turns it on. */
export default function NewsEmailsCard() {
  const [on, setOn] = useState<boolean | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/me/news')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setOn(d.subscribed))
      .catch(() => {})
  }, [])

  if (on === null) return null

  const toggle = async (subscribed: boolean) => {
    setSaving(true)
    const res = await fetch('/api/me/news', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscribed, source: 'settings_web' }),
    }).catch(() => null)
    setSaving(false)
    if (!res?.ok) return toast.error('Couldn’t save')
    setOn(subscribed)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">News and offers from Join Jamii</CardTitle>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">Emails about what’s new on Join Jamii, and our offers.</p>
        <Switch aria-label="News and offers from Join Jamii by email" checked={on} disabled={saving} onCheckedChange={toggle} />
      </CardContent>
    </Card>
  )
}
