'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { LISTING_COUNTRIES } from '@jamii/validation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useViewerState } from '@/hooks/use-viewer'
import { withCallback } from '@/lib/safe-redirect'

const HERE = '/services/african-shops/suggest'
const HINT = 'text-sm text-[var(--clay-600)] dark:text-[var(--clay-300)]'
const PANEL = 'mt-8 rounded-lg bg-[var(--sand)] p-6 text-[var(--clay)] dark:bg-[var(--clay-800)] dark:text-[var(--clay-50)]'
const PRIMARY = 'bg-[var(--terracotta)] text-white hover:bg-[var(--terracotta-light)]'
const FIELD = 'h-12 text-base'

export function SuggestShopForm({ town, country }: { town?: string; country: string }) {
  const { viewer, loaded } = useViewerState()
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState<string | null>(null)
  const [error, setError] = useState<{ text: string; url?: string } | null>(null)
  const messageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (error || sent) messageRef.current?.focus()
  }, [error, sent])

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/shops/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, is_butcher: data.is_butcher === 'on' }),
      })
      const body = await res.json().catch(() => ({}))
      if (res.ok) setSent(String(data.name))
      else setError({ text: body.error || 'We couldn’t send your suggestion. Please try again.', url: body.url })
    } catch {
      setError({ text: 'We couldn’t send your suggestion. Check your connection and try again.' })
    } finally {
      setBusy(false)
    }
  }

  if (!loaded) return <p className={`mt-8 ${HINT}`}>Loading…</p>

  if (!viewer) {
    return (
      <div className={PANEL}>
        <p>Join Jamii first, so we can tell you when the shop is listed. It&rsquo;s free, and we&rsquo;ll bring you back here.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button asChild className={PRIMARY}>
            <Link href={withCallback('/signup', HERE)}>Join free</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={withCallback('/login', HERE)}>Sign in</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (sent) {
    return (
      <div ref={messageRef} tabIndex={-1} role="status" className={PANEL}>
        <p className="font-semibold">Thanks, we&rsquo;ve got {sent}.</p>
        <p className="mt-2">We&rsquo;ll check it and send you a notification when it&rsquo;s listed.</p>
        <Button onClick={() => setSent(null)} variant="outline" className="mt-4">
          Suggest another shop
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-6" aria-label="Suggest a shop">
      <div className="space-y-2">
        <Label htmlFor="name">Shop name</Label>
        <Input id="name" name="name" required minLength={2} maxLength={120} className={FIELD} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="street">Street address</Label>
        <Input id="street" name="street" required minLength={3} maxLength={160} className={FIELD} />
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="town">Town or city</Label>
          <Input id="town" name="town" required minLength={2} maxLength={80} defaultValue={town} className={FIELD} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="postcode">Postcode or zip code</Label>
          <Input id="postcode" name="postcode" required minLength={3} maxLength={12} autoCapitalize="characters" className={FIELD} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="country">Country</Label>
        <select
          id="country"
          name="country"
          defaultValue={country}
          className="h-12 w-full rounded-md border border-input bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--terracotta)]"
        >
          {LISTING_COUNTRIES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <label className="flex items-center gap-3 py-1">
        <input type="checkbox" name="is_butcher" className="h-5 w-5 accent-[var(--terracotta)]" />
        It has a butcher or meat counter
      </label>
      <div className="space-y-2">
        <Label htmlFor="note">What does it sell? (optional)</Label>
        <Textarea id="note" name="note" rows={3} maxLength={500} aria-describedby="note-hint" className="text-base" />
        <p id="note-hint" className={HINT}>
          For example goat, yams or pumpkin leaves. This helps us check it&rsquo;s right for the list.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="phone">Shop phone (optional)</Label>
          <Input id="phone" name="phone" type="tel" maxLength={30} autoComplete="off" className={FIELD} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="website">Website (optional)</Label>
          <Input id="website" name="website" inputMode="url" maxLength={300} autoCapitalize="none" className={FIELD} />
        </div>
      </div>
      {error && (
        <div ref={messageRef} tabIndex={-1} role="alert" className="text-red-700 dark:text-red-300">
          {error.text}{' '}
          {error.url && (
            <Link href={error.url} className="underline underline-offset-4">
              See it on the list
            </Link>
          )}
        </div>
      )}
      <Button type="submit" disabled={busy} className={`h-12 px-6 ${PRIMARY}`}>
        {busy && <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />}
        {busy ? 'Sending…' : 'Send suggestion'}
      </Button>
    </form>
  )
}
