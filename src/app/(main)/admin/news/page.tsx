'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Loader2, Megaphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const EMPTY = { subject: '', body: '', cta_url: '', cta_label: '' }

/** Email Join Jamii news to members who said yes to it. Admins only. */
export default function AdminNewsPage() {
  const [form, setForm] = useState(EMPTY)
  const [count, setCount] = useState<number | null>(null)
  const [forbidden, setForbidden] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch('/api/admin/news')
      .then(async (r) => (r.ok ? setCount((await r.json()).recipients) : setForbidden(r.status === 403)))
      .catch(() => {})
  }, [])

  const set = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) => {
    setForm({ ...form, [key]: e.target.value })
    setConfirming(false)
  }

  const send = async (mode: 'test' | 'send') => {
    setBusy(true)
    const res = await fetch('/api/admin/news', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, cta_url: form.cta_url || null, cta_label: form.cta_label || null, mode }),
    }).catch(() => null)
    const out = await res?.json().catch(() => ({}))
    setBusy(false)
    setConfirming(false)
    if (!res?.ok) return toast.error(out?.error || 'Something went wrong. Check before sending again.')
    if (mode === 'test') return toast.success('Test sent to your own email address')
    toast.success(`Sent to ${out.delivered} of ${out.recipients} members`)
    setForm(EMPTY)
  }

  if (forbidden) return <div className="container mx-auto px-4 py-10">Admins only.</div>

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold flex items-center gap-2"><Megaphone className="h-6 w-6" /> News emails</h1>
      <p className="text-sm text-muted-foreground">
        {count === null ? 'Counting members…' : `${count} ${count === 1 ? 'member has' : 'members have'} said yes to news and offers.`}{' '}
        Only they get these emails, and every email has an unsubscribe link.
      </p>
      <div className="space-y-2">
        <Label htmlFor="subject">Subject</Label>
        <Input id="subject" maxLength={120} value={form.subject} onChange={set('subject')} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="body">Message</Label>
        <Textarea id="body" rows={10} maxLength={8000} value={form.body} onChange={set('body')} />
        <p className="text-xs text-muted-foreground">Leave a blank line between paragraphs.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="cta_url">Button link (optional)</Label>
          <Input id="cta_url" type="url" placeholder="https://joinjamii.com/events" value={form.cta_url} onChange={set('cta_url')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cta_label">Button text</Label>
          <Input id="cta_label" maxLength={40} placeholder="Find out more" value={form.cta_label} onChange={set('cta_label')} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" disabled={busy} onClick={() => send('test')}>Send me a test</Button>
        {confirming ? (
          <>
            <Button disabled={busy} onClick={() => send('send')} className="bg-[var(--terracotta)] text-white">
              {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Yes, email {count} {count === 1 ? 'member' : 'members'}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={() => setConfirming(false)}>Cancel</Button>
          </>
        ) : (
          <Button disabled={busy || !count || !form.subject.trim() || !form.body.trim()} onClick={() => setConfirming(true)} className="bg-[var(--terracotta)] text-white">
            Send to members
          </Button>
        )}
      </div>
    </div>
  )
}
