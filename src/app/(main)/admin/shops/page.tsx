'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import { Store } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ShopSuggestions } from '@/components/features/ShopSuggestions'
import { domainFromWebsite, emailDomain, isFreeEmailDomain } from '@/lib/business/config'
import { shopAddress, type DirectoryShop } from '@/lib/shops'

type Status = 'pending' | 'approved' | 'rejected'

interface Claim {
  id: string
  profile_id: string
  role: string
  contact_phone: string
  proof: string
  description: string
  status: Status
  review_note: string | null
  created_at: string
  shop: DirectoryShop
  account_name: string | null
  account_email: string
  account_country: string | null
  account_created_at: string
}

/** The member's sign-in email is on the shop's own website domain: strong evidence. */
function emailMatchesWebsite(claim: Claim): boolean {
  const site = claim.shop.website && domainFromWebsite(claim.shop.website)
  const mail = emailDomain(claim.account_email)
  return Boolean(site) && !isFreeEmailDomain(mail) && mail === site
}

async function patch(body: object): Promise<string | null> {
  const res = await fetch('/api/admin/shops', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (res.ok) return null
  return (await res.json().catch(() => ({}))).error || 'Failed'
}

/** Check who runs a shop before handing it over, and take shops down. Admins only. */
export default function AdminShopsPage() {
  const [status, setStatus] = useState<Status>('pending')
  const [claims, setClaims] = useState<Claim[] | null>(null)
  const [forbidden, setForbidden] = useState(false)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [q, setQ] = useState('')
  const [shops, setShops] = useState<DirectoryShop[] | null>(null)

  const load = useCallback(async () => {
    setClaims(null)
    const res = await fetch(`/api/admin/shops?status=${status}`)
    if (res.status === 401 || res.status === 403) return setForbidden(true)
    setClaims(res.ok ? (await res.json()).claims : [])
  }, [status])

  useEffect(() => {
    load()
  }, [load])

  const search = async () => {
    if (!q.trim()) return setShops(null)
    const res = await fetch(`/api/admin/shops?q=${encodeURIComponent(q.trim())}`)
    setShops(res.ok ? (await res.json()).shops : [])
  }

  const decide = async (claim: Claim, action: 'approve' | 'reject') => {
    const note = notes[claim.id]?.trim()
    if (action === 'reject' && !note) return toast.error('Add a note saying why')
    setBusy(true)
    const error = await patch(action === 'approve' ? { action, claim_id: claim.id } : { action, claim_id: claim.id, note })
    setBusy(false)
    if (error) return toast.error(error)
    toast.success(action === 'approve' ? `${claim.shop.name} handed over` : 'Claim turned down')
    load()
  }

  const setHidden = async (shop: DirectoryShop, hide: boolean) => {
    setBusy(true)
    const error = await patch({ action: hide ? 'hide' : 'show', shop_id: shop.id })
    setBusy(false)
    if (error) return toast.error(error)
    toast.success(`${shop.name} ${hide ? 'hidden' : 'back on the site'}`)
    search()
  }

  if (forbidden) return <div className="container mx-auto px-4 py-10">Admins only.</div>

  return (
    <div className="container mx-auto max-w-4xl space-y-4 px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <Store aria-hidden="true" className="h-6 w-6" /> Shop claims
      </h1>
      <p className="text-sm text-muted-foreground">
        Before you approve, call the shop on its published number, not the one in the claim, and ask for the person.
      </p>
      <div className="flex gap-2">
        {(['pending', 'approved', 'rejected'] as Status[]).map((s) => (
          <Button key={s} size="sm" variant={status === s ? 'default' : 'outline'} onClick={() => setStatus(s)}>
            {s[0].toUpperCase() + s.slice(1)}
          </Button>
        ))}
      </div>
      {!claims && <p className="text-sm text-muted-foreground">Loading…</p>}
      {claims?.length === 0 && <p className="text-sm text-muted-foreground">Nothing here.</p>}
      {claims?.map((c) => (
        <Card key={c.id}>
          <CardContent className="space-y-2 pt-6 text-sm">
            <p className="text-lg font-semibold">{c.shop.name}</p>
            <p>{shopAddress(c.shop)}</p>
            <p>
              Published number: {c.shop.phone ?? 'none, so look the shop up'}
              {c.shop.website && (
                <>
                  {' · '}
                  <a href={c.shop.website} target="_blank" rel="noopener noreferrer nofollow" className="underline">
                    website
                  </a>
                </>
              )}
            </p>
            <p>
              Claimed {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })} by{' '}
              <Link href={`/profile/${c.profile_id}`} className="underline">
                {c.account_name || c.account_email}
              </Link>{' '}
              ({c.role}), {c.account_email}, {c.contact_phone}
            </p>
            <p>
              Lives in {c.account_country || 'not given'}, joined{' '}
              {formatDistanceToNow(new Date(c.account_created_at), { addSuffix: true })}
              {emailMatchesWebsite(c) && '. Their email is on the shop’s website domain.'}
            </p>
            <p className="whitespace-pre-wrap">How to check: {c.proof}</p>
            <p className="whitespace-pre-wrap text-muted-foreground">Listing text: {c.description}</p>
            {c.review_note && <p>Note: {c.review_note}</p>}
            {c.status === 'pending' && (
              <>
                <Input
                  aria-label="Note to the member"
                  placeholder="Note to the member (required to turn down)"
                  value={notes[c.id] ?? ''}
                  onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })}
                />
                <div className="flex gap-2">
                  <Button size="sm" disabled={busy} onClick={() => decide(c, 'approve')} className="bg-green-700 text-white">
                    Approve
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => decide(c, 'reject')}>
                    Turn down
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      ))}

      <ShopSuggestions />

      <h2 className="pt-6 text-xl font-semibold">Take a shop down</h2>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          search()
        }}
      >
        <Input type="search" aria-label="Find a shop" placeholder="Name, town or postcode" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button type="submit" variant="outline">Find</Button>
      </form>
      {shops?.length === 0 && <p className="text-sm text-muted-foreground">No shops found.</p>}
      <ul className="divide-y">
        {shops?.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-4 py-3 text-sm">
            <span>
              <span className="font-medium">{s.name}</span>, {shopAddress(s)}
            </span>
            {s.service_id ? (
              <Link href={`/services/${s.service_id}`} className="underline">Owner’s listing</Link>
            ) : (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => setHidden(s, s.status === 'listed')}>
                {s.status === 'listed' ? 'Hide' : 'Put back'}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
