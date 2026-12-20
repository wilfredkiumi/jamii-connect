'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { listNotifications, markNotificationsRead, unreadNotificationCount } from '@/lib/api/client'
import type { Notification } from '@/lib/db/notifications'
import { timeAgo } from './time-ago'

const POLL_MS = 60_000

/** The bell in the header: unread badge, latest activity, mark all read. */
export default function NotificationBell() {
  const router = useRouter()
  const [unread, setUnread] = useState(0)
  const [items, setItems] = useState<Notification[] | null>(null)

  const refreshCount = useCallback(async () => {
    if (document.visibilityState !== 'visible') return
    const { data } = await unreadNotificationCount()
    if (data) setUnread(data.unread)
  }, [])

  useEffect(() => {
    refreshCount()
    const timer = setInterval(refreshCount, POLL_MS)
    document.addEventListener('visibilitychange', refreshCount)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshCount)
    }
  }, [refreshCount])

  const load = async () => {
    const { data } = await listNotifications<Notification>({ limit: 8 })
    if (data) {
      setItems(data.items)
      setUnread(data.unread)
    }
  }

  const open = async (n: Notification) => {
    if (!n.read_at) {
      const { data } = await markNotificationsRead([n.id])
      if (data) setUnread(data.unread)
    }
    if (n.url) router.push(n.url)
  }

  const markAll = async () => {
    const { data } = await markNotificationsRead()
    if (data) setUnread(data.unread)
    setItems((prev) => prev?.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })) ?? null)
  }

  return (
    <DropdownMenu onOpenChange={(o) => o && load()}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-[var(--terracotta)] px-1 text-[10px] font-semibold leading-[18px] text-white text-center">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <DropdownMenuLabel className="flex items-center justify-between px-3 py-2">
          <span>Notifications</span>
          {unread > 0 && (
            <button type="button" onClick={markAll} className="text-xs font-normal text-[var(--terracotta)] hover:underline">
              Mark all read
            </button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="m-0" />
        <div className="max-h-96 overflow-y-auto">
          {items === null ? (
            <p className="p-4 text-sm text-muted-foreground">Loading…</p>
          ) : items.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">Nothing yet. Connect with people and join events to get going.</p>
          ) : (
            items.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => open(n)}
                className={`block w-full text-left px-3 py-2.5 hover:bg-[var(--clay-50)] border-b border-[var(--clay-100)] ${n.read_at ? '' : 'bg-[var(--clay-50)]'}`}
              >
                <p className="text-sm flex items-start gap-2">
                  {!n.read_at && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--terracotta)]" aria-label="Unread" />}
                  <span className={n.read_at ? 'text-[var(--clay-600)]' : 'font-medium'}>{n.title}</span>
                </p>
                {n.body && <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{n.body}</p>}
                <p className="text-[11px] text-muted-foreground mt-0.5">{timeAgo(n.created_at)}</p>
              </button>
            ))
          )}
        </div>
        <div className="flex justify-between px-3 py-2 text-xs">
          <Link href="/notifications" className="text-[var(--terracotta)] hover:underline">See all</Link>
          <Link href="/notifications?tab=settings" className="text-muted-foreground hover:underline">Settings</Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
