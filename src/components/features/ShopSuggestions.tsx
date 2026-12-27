'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface Suggestion {
  id: string
  profile_id: string
  name: string
  street: string
  town: string
  postcode: string
  country: string
  phone: string | null
  website: string | null
  is_butcher: boolean
  note: string | null
  created_at: string
  account_name: string | null
  account_email: string
}

const FIELDS = [
  ['name', 'Name'],
  ['street', 'Street'],
  ['town', 'Town'],
  ['postcode', 'Postcode'],
  ['phone', 'Phone'],
  ['website', 'Website'],
] as const

/** Members' suggestions waiting for an admin to check, correct and add. */
export function ShopSuggestions() {
  const [items, setItems] = useState<Suggestion[] | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/shops?list=suggestions')
    setItems(res.ok ? (await res.json()).suggestions : [])
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const send = async (body: object, done: string) => {
    setBusy(true)
    const res = await fetch('/api/admin/shops', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    setBusy(false)
    if (!res.ok) return toast.error((await res.json().catch(() => ({}))).error || 'Failed')
    toast.success(done)
    load()
  }

  const add = (e: React.FormEvent<HTMLFormElement>, item: Suggestion) => {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    const { note, ...shop } = data
    const reject = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'reject'
    if (reject) {
      if (!String(note).trim()) return toast.error('Add a note saying why')
      return send({ action: 'reject_suggestion', suggestion_id: item.id, note }, 'Suggestion turned down')
    }
    return send(
      {
        action: 'add_suggestion',
        suggestion_id: item.id,
        shop: { ...shop, country: item.country, is_butcher: shop.is_butcher === 'on' },
      },
      `${shop.name} added`
    )
  }

  return (
    <section className="space-y-4 pt-6">
      <h2 className="text-xl font-semibold">Suggested shops</h2>
      <p className="text-sm text-muted-foreground">
        Look the shop up first. &ldquo;Page&rdquo; is the town page it shows on, such as London for a shop in Enfield.
      </p>
      {!items && <p className="text-sm text-muted-foreground">Loading…</p>}
      {items?.length === 0 && <p className="text-sm text-muted-foreground">No suggestions waiting.</p>}
      {items?.map((item) => (
        <Card key={item.id}>
          <CardContent className="pt-6 text-sm">
            <form onSubmit={(e) => add(e, item)} className="space-y-4" aria-label={`Suggestion: ${item.name}`}>
              <p>
                From{' '}
                <Link href={`/profile/${item.profile_id}`} className="underline">
                  {item.account_name || item.account_email}
                </Link>{' '}
                {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}. {item.country}.
              </p>
              {item.note && <p className="whitespace-pre-wrap">Sells: {item.note}</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                {FIELDS.map(([key, label]) => (
                  <div key={key} className="space-y-1">
                    <Label htmlFor={`${key}-${item.id}`}>{label}</Label>
                    <Input id={`${key}-${item.id}`} name={key} defaultValue={item[key] ?? ''} />
                  </div>
                ))}
                <div className="space-y-1">
                  <Label htmlFor={`city-${item.id}`}>Page</Label>
                  <Input id={`city-${item.id}`} name="city" defaultValue={item.town} />
                </div>
                <label className="flex items-center gap-2 self-end py-2">
                  <input type="checkbox" name="is_butcher" defaultChecked={item.is_butcher} className="h-5 w-5" />
                  Butcher or meat counter
                </label>
              </div>
              <Input name="note" aria-label="Note to the member" placeholder="Note to the member (required to turn down)" />
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={busy} className="bg-green-700 text-white">
                  Add to the list
                </Button>
                <Button type="submit" value="reject" size="sm" variant="outline" disabled={busy}>
                  Turn down
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ))}
    </section>
  )
}
