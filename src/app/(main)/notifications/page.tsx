'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import {
  getNotificationPreferences,
  listNotifications,
  markNotificationsRead,
  saveNotificationPreferences,
} from '@/lib/api/client'
import type { Notification } from '@/lib/db/notifications'
import { timeAgo } from '@/components/features/notifications/time-ago'
import NewsEmailsCard from '@/components/features/NewsEmailsCard'
import SponsoredTopicsCard from '@/components/features/SponsoredTopicsCard'

type Frequency = 'daily' | 'weekly' | 'off'
interface Prefs {
  push: Record<string, boolean>
  digest_frequency: Frequency
}

const CATEGORIES: Array<{ key: string; label: string; hint: string }> = [
  { key: 'connections', label: 'Connections', hint: 'Requests, and when someone accepts yours' },
  { key: 'events', label: 'Events', hint: 'When people RSVP to events you’re running' },
  { key: 'posts', label: 'Posts', hint: 'Likes on your posts' },
  { key: 'forums', label: 'Forums', hint: 'Replies to topics you started' },
  { key: 'invites', label: 'Invites', hint: 'When someone joins with your invite' },
]

const FREQUENCIES: Array<{ value: Frequency; label: string; hint: string }> = [
  { value: 'daily', label: 'Daily', hint: 'A short round-up each morning when there’s something new' },
  { value: 'weekly', label: 'Weekly', hint: 'One email on Monday mornings' },
  { value: 'off', label: 'Off', hint: 'No digest emails' },
]

export default function NotificationsPage() {
  const router = useRouter()
  const [tab, setTab] = useState('inbox')
  const [items, setItems] = useState<Notification[] | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [prefs, setPrefs] = useState<Prefs | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('tab') === 'settings') setTab('settings')
    listNotifications<Notification>({ limit: 30 }).then(({ data }) => {
      setItems(data?.items ?? [])
      setHasMore((data?.items.length ?? 0) === 30)
    })
    getNotificationPreferences().then(({ data }) => setPrefs(data ?? { push: {}, digest_frequency: 'weekly' }))
  }, [])

  const loadMore = async () => {
    const last = items?.[items.length - 1]
    if (!last) return
    const { data } = await listNotifications<Notification>({ limit: 30, before: last.created_at })
    setItems((prev) => [...(prev ?? []), ...(data?.items ?? [])])
    setHasMore((data?.items.length ?? 0) === 30)
  }

  const markAll = async () => {
    await markNotificationsRead()
    setItems((prev) => prev?.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })) ?? null)
  }

  const open = async (n: Notification) => {
    if (!n.read_at) await markNotificationsRead([n.id])
    if (n.url) router.push(n.url)
  }

  const save = async (next: Prefs) => {
    const previous = prefs
    setPrefs(next)
    setSaving(true)
    const { error } = await saveNotificationPreferences(next)
    setSaving(false)
    if (error) {
      setPrefs(previous)
      toast.error(error.message)
    } else {
      toast.success('Saved')
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <h1 className="text-3xl font-bold text-[var(--clay)] mb-6">Notifications</h1>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="inbox">Inbox</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="inbox" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Activity</CardTitle>
              {items?.some((n) => !n.read_at) && (
                <Button variant="ghost" size="sm" onClick={markAll}>Mark all read</Button>
              )}
            </CardHeader>
            <CardContent className="p-0">
              {items === null ? (
                <p className="p-6 text-sm text-muted-foreground">Loading…</p>
              ) : items.length === 0 ? (
                <p className="p-6 text-sm text-muted-foreground">
                  Nothing yet. When people connect with you, reply to you or join your events, you’ll see it here.
                </p>
              ) : (
                <ul>
                  {items.map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => open(n)}
                        className={`block w-full text-left px-6 py-3 border-t border-[var(--clay-100)] hover:bg-[var(--clay-50)] ${n.read_at ? '' : 'bg-[var(--clay-50)]'}`}
                      >
                        <p className="text-sm flex items-start gap-2">
                          {!n.read_at && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--terracotta)]" aria-label="Unread" />}
                          <span className={n.read_at ? '' : 'font-medium'}>{n.title}</span>
                        </p>
                        {n.body && <p className="text-sm text-muted-foreground mt-0.5">{n.body}</p>}
                        <p className="text-xs text-muted-foreground mt-1">{timeAgo(n.created_at)}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {hasMore && (
                <div className="p-4 text-center">
                  <Button variant="outline" size="sm" onClick={loadMore}>Load more</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="mt-4 space-y-6">
          {!prefs ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Email digest</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    People to meet, events, jobs and conversations picked for you, plus anything you missed.
                  </p>
                </CardHeader>
                <CardContent className="space-y-2" role="radiogroup" aria-label="Digest frequency">
                  {FREQUENCIES.map((f) => (
                    <label
                      key={f.value}
                      className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer ${prefs.digest_frequency === f.value ? 'border-[var(--terracotta)] bg-[var(--clay-50)]' : 'border-[var(--clay-200)]'}`}
                    >
                      <input
                        type="radio"
                        name="digest"
                        className="mt-1 accent-[var(--terracotta)]"
                        checked={prefs.digest_frequency === f.value}
                        disabled={saving}
                        onChange={() => save({ ...prefs, digest_frequency: f.value })}
                      />
                      <span>
                        <span className="block text-sm font-medium">{f.label}</span>
                        <span className="block text-xs text-muted-foreground">{f.hint}</span>
                      </span>
                    </label>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Phone notifications</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Push alerts in the Join Jamii app. Everything still appears in your inbox here.
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {CATEGORIES.map((c) => (
                    <div key={c.key} className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium">{c.label}</p>
                        <p className="text-xs text-muted-foreground">{c.hint}</p>
                      </div>
                      <Switch
                        aria-label={`Push notifications for ${c.label}`}
                        checked={prefs.push[c.key] !== false}
                        disabled={saving}
                        onCheckedChange={(checked) => save({ ...prefs, push: { ...prefs.push, [c.key]: checked } })}
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>

              <NewsEmailsCard />

              <SponsoredTopicsCard />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
