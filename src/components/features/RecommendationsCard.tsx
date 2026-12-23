'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Sparkles, UserPlus, Calendar, MessageSquare, Briefcase, MapPin } from 'lucide-react'
import { getRecommendations } from '@/lib/api/client'
import ConnectDialog from '@/components/features/ConnectDialog'
import type { Recommendations, RecommendedPerson } from '@/lib/recommendations'

const initials = (name: string | null) =>
  (name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

const when = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

function Empty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="py-6 text-center text-sm text-muted-foreground">
      {text}{' '}
      <Link href={href} className="text-[var(--terracotta)] underline">
        {cta}
      </Link>
    </div>
  )
}

/** "Picked for you": people, events, conversations and jobs, with a one-line reason each. */
export default function RecommendationsCard() {
  const [recs, setRecs] = useState<Recommendations | null>(null)
  const [loading, setLoading] = useState(true)
  const [connectTo, setConnectTo] = useState<RecommendedPerson | null>(null)
  const [requested, setRequested] = useState<Set<string>>(new Set())

  useEffect(() => {
    getRecommendations<Recommendations>().then(({ data }) => {
      setRecs(data)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <Card className="border-[var(--clay-200)]">
        <CardContent className="py-6 text-sm text-muted-foreground">Finding your people…</CardContent>
      </Card>
    )
  }
  if (!recs) return null

  const people = recs.people.filter((p) => !requested.has(p.id))

  return (
    <Card className="border-[var(--clay-200)]">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-[var(--clay)]">
          <Sparkles className="h-5 w-5 text-[var(--gold)]" />
          Picked for you
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Based on where you live, where you’re from and what you’re into.{' '}
          <Link href="/profile" className="underline">Update your profile</Link> for better matches.
        </p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="people">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="people"><UserPlus className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">People</span></TabsTrigger>
            <TabsTrigger value="events"><Calendar className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">Events</span></TabsTrigger>
            <TabsTrigger value="topics"><MessageSquare className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">Forums</span></TabsTrigger>
            <TabsTrigger value="jobs"><Briefcase className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">Jobs</span></TabsTrigger>
          </TabsList>

          <TabsContent value="people" className="mt-4">
            {people.length === 0 ? (
              <Empty text="No suggestions yet." href="/connections" cta="Browse all members" />
            ) : (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {people.map((p) => (
                  <li key={p.id} className="flex items-start gap-3 rounded-lg border border-[var(--clay-200)] p-3">
                    <Link href={`/profile/${p.id}`}>
                      <Avatar className="h-11 w-11">
                        <AvatarImage src={p.avatar_url ?? undefined} alt={p.full_name ?? ''} />
                        <AvatarFallback>{initials(p.full_name)}</AvatarFallback>
                      </Avatar>
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/profile/${p.id}`} className="font-medium hover:underline">
                        {p.full_name || p.username || 'Jamii member'}
                      </Link>
                      <p className="text-xs text-muted-foreground truncate">
                        {[p.profession, p.location || p.country].filter(Boolean).join(' · ')}
                      </p>
                      {p.reason && <p className="text-xs text-[var(--forest)] mt-1">{p.reason}</p>}
                    </div>
                    <Button
                      size="sm"
                      className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
                      onClick={() => setConnectTo(p)}
                    >
                      Connect
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>

          <TabsContent value="events" className="mt-4">
            {recs.events.length === 0 ? (
              <Empty text="No upcoming events match yet." href="/events" cta="See all events" />
            ) : (
              <ul className="space-y-3">
                {recs.events.map((e) => (
                  <li key={e.id}>
                    <Link href={`/events/${e.id}`} className="block rounded-lg border border-[var(--clay-200)] p-3 hover:border-[var(--terracotta)]">
                      <p className="font-medium">{e.title}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" /> {when(e.start_date)}
                        <MapPin className="h-3 w-3 ml-2" /> {e.is_virtual ? 'Online' : e.location}
                        {e.is_free && <span className="ml-2">· Free</span>}
                      </p>
                      {e.reason && <p className="text-xs text-[var(--forest)] mt-1">{e.reason}</p>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>

          <TabsContent value="topics" className="mt-4">
            {recs.topics.length === 0 ? (
              <Empty text="No conversations to suggest yet." href="/forums" cta="Visit the forums" />
            ) : (
              <ul className="space-y-3">
                {recs.topics.map((t) => (
                  <li key={t.id}>
                    <Link href={t.url} className="block rounded-lg border border-[var(--clay-200)] p-3 hover:border-[var(--terracotta)]">
                      <p className="font-medium">{t.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {t.replies_count} {t.replies_count === 1 ? 'reply' : 'replies'}
                      </p>
                      {t.reason && <p className="text-xs text-[var(--forest)] mt-1">{t.reason}</p>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>

          <TabsContent value="jobs" className="mt-4">
            {recs.jobs.length === 0 ? (
              <Empty text="No jobs match your skills yet." href="/jobs" cta="Browse jobs" />
            ) : (
              <ul className="space-y-3">
                {recs.jobs.map((j) => (
                  <li key={j.id}>
                    <Link href={`/jobs/${j.id}`} className="block rounded-lg border border-[var(--clay-200)] p-3 hover:border-[var(--terracotta)]">
                      <p className="font-medium">{j.title}</p>
                      <p className="text-xs text-muted-foreground">{j.company} · {j.location}</p>
                      {j.reason && <p className="text-xs text-[var(--forest)] mt-1">{j.reason}</p>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>

      {connectTo && (
        <ConnectDialog
          person={connectTo}
          open
          onOpenChange={(open) => !open && setConnectTo(null)}
          onSent={() => setRequested((prev) => new Set(prev).add(connectTo.id))}
        />
      )}
    </Card>
  )
}
