'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useViewerState } from '@/hooks/use-viewer'
import { withCallback } from '@/lib/safe-redirect'

interface Claim {
  status: 'pending' | 'approved' | 'rejected'
  review_note: string | null
}

const ROLES = [
  { value: 'owner', label: 'I own it' },
  { value: 'manager', label: 'I manage it' },
  { value: 'staff', label: 'I work there' },
] as const

const HINT = 'text-sm text-[var(--clay-600)] dark:text-[var(--clay-300)]'
const PANEL = 'mt-8 rounded-lg bg-[var(--sand)] p-6 text-[var(--clay)] dark:bg-[var(--clay-800)] dark:text-[var(--clay-50)]'
const PRIMARY = 'bg-[var(--terracotta)] text-white hover:bg-[var(--terracotta-light)]'

export function ClaimShopForm({ slug, shopName, claimed }: { slug: string; shopName: string; claimed: boolean }) {
  const { viewer, loaded } = useViewerState()
  const [claim, setClaim] = useState<Claim | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const api = `/api/shops/${slug}/claim`

  useEffect(() => {
    if (!viewer) return
    let alive = true
    fetch(api)
      .then((r) => (r.ok ? r.json() : { claim: null }))
      .catch(() => ({ claim: null }))
      .then((body) => alive && setClaim(body.claim))
    return () => {
      alive = false
    }
  }, [viewer, api])

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(api, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const body = await res.json().catch(() => ({}))
      if (res.ok) setClaim(body.claim)
      else setError(body.error || 'We couldn’t send your claim. Please try again.')
    } catch {
      setError('We couldn’t send your claim. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  if (loaded && !viewer && !claimed) {
    const here = `/services/african-shops/claim/${slug}`
    return (
      <div className={PANEL}>
        <p>Join Jamii first, so we know who&rsquo;s claiming the shop. It&rsquo;s free, and we&rsquo;ll bring you back here.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button asChild className={PRIMARY}>
            <Link href={withCallback('/signup', here)}>Join free</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={withCallback('/login', here)}>Sign in</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (claim?.status === 'approved') {
    return (
      <div className={PANEL} role="status">
        <p>{shopName} is yours to manage.</p>
        <Button asChild className={`mt-4 ${PRIMARY}`}>
          <Link href="/my-listings?tab=services">Go to my listings</Link>
        </Button>
      </div>
    )
  }

  if (claimed) {
    return (
      <div className={PANEL}>
        <p>
          This shop has already been claimed. If you run it and didn&rsquo;t claim it, email{' '}
          <a href="mailto:hello@joinjamii.com" className="underline underline-offset-4">
            hello@joinjamii.com
          </a>
          .
        </p>
      </div>
    )
  }

  if (!loaded || claim === undefined) return <p className={`mt-8 ${HINT}`}>Loading…</p>

  if (claim?.status === 'pending') {
    return (
      <div className={PANEL} role="status">
        <p className="font-semibold">We&rsquo;ve got your claim.</p>
        <p className="mt-2">
          We&rsquo;ll check it and send you a notification. We may call the shop, so let whoever answers the phone know.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-6" aria-label={`Claim ${shopName}`}>
      {claim?.status === 'rejected' && (
        <p className={PANEL}>
          We couldn&rsquo;t confirm your last claim{claim.review_note ? `: ${claim.review_note}` : '.'} You can try again
          below.
        </p>
      )}
      <fieldset>
        <legend className="text-sm font-medium">What&rsquo;s your role?</legend>
        <div className="mt-2 flex flex-wrap gap-x-6">
          {ROLES.map((role, i) => (
            <label key={role.value} className="flex items-center gap-2 py-2">
              <input
                type="radio"
                name="role"
                value={role.value}
                defaultChecked={i === 0}
                className="h-5 w-5 accent-[var(--terracotta)]"
              />
              {role.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-2">
        <Label htmlFor="contact_phone">Your phone number</Label>
        <Input
          id="contact_phone"
          name="contact_phone"
          type="tel"
          autoComplete="tel"
          required
          minLength={9}
          maxLength={30}
          aria-describedby="phone-hint"
          className="h-12 text-base"
        />
        <p id="phone-hint" className={HINT}>
          Only for checking your claim. We won&rsquo;t publish it.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="proof">How can we check you run the shop?</Label>
        <Textarea
          id="proof"
          name="proof"
          required
          minLength={10}
          maxLength={1000}
          rows={3}
          aria-describedby="proof-hint"
          className="text-base"
        />
        <p id="proof-hint" className={HINT}>
          For example, a link to the shop&rsquo;s Facebook or Instagram page, its company number, or a good time to call
          the shop and ask for you.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Tell people about the shop</Label>
        <Textarea
          id="description"
          name="description"
          required
          minLength={30}
          maxLength={2000}
          rows={6}
          aria-describedby="description-hint"
          className="text-base"
        />
        <p id="description-hint" className={HINT}>
          What you sell, where it&rsquo;s from and when you&rsquo;re open. This goes on your listing once we approve it, and
          you can edit it later.
        </p>
      </div>
      {error && (
        <p ref={errorRef} tabIndex={-1} role="alert" className="text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy} className={`h-12 px-6 ${PRIMARY}`}>
        {busy && <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />}
        {busy ? 'Sending…' : 'Send claim'}
      </Button>
    </form>
  )
}
