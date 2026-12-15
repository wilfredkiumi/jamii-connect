import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Users,
  Calendar,
  Briefcase,
  Sparkles,
  ArrowRight,
} from 'lucide-react'
import { communities, getCommunityBySlug } from '@/lib/communities-data'

export const dynamic = 'force-dynamic'

export function generateStaticParams() {
  return communities.map((c) => ({ country: c.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ country: string }> }) {
  const { country } = await params
  const community = getCommunityBySlug(country)
  if (!community) return { title: 'Community not found — Jamii Connect' }
  return {
    title: `${community.name} diaspora community — Jamii Connect`,
    description: community.blurb,
  }
}

export default async function CommunityPage({
  params,
}: {
  params: Promise<{ country: string }>
}) {
  const { country } = await params
  const community = getCommunityBySlug(country)
  if (!community) notFound()

  const heritageQuery = community.heritage[0]

  const tiles = [
    {
      icon: Users,
      title: 'Members',
      body: `Find ${community.name} diaspora members around the world.`,
      href: `/search?country=${encodeURIComponent(heritageQuery)}`,
      cta: 'Browse members',
    },
    {
      icon: Calendar,
      title: 'Events',
      body: `Cultural, networking, and social events from the ${community.name} community.`,
      href: `/events?country=${encodeURIComponent(heritageQuery)}`,
      cta: 'See events',
    },
    {
      icon: Briefcase,
      title: 'Jobs',
      body: `Diaspora-friendly roles and opportunities.`,
      href: `/jobs?country=${encodeURIComponent(heritageQuery)}`,
      cta: 'View jobs',
    },
    {
      icon: Sparkles,
      title: 'Services',
      body: `Professional services offered by ${community.name} diaspora members.`,
      href: `/services?country=${encodeURIComponent(heritageQuery)}`,
      cta: 'Find services',
    },
  ]

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      <section className="mb-10">
        <Link
          href="/communities"
          className="text-sm text-[var(--clay-500)] hover:text-[var(--terracotta)]"
        >
          ← All communities
        </Link>
        <div className="flex items-center gap-4 mt-4">
          <span className="text-5xl">{community.flag}</span>
          <div>
            <h1 className="text-display text-3xl md:text-4xl font-bold text-[var(--clay)]">
              {community.name} diaspora
            </h1>
            <p className="text-[var(--clay-500)]">{community.members} members</p>
          </div>
        </div>
        <p className="text-lg text-[var(--clay-600)] mt-4 max-w-2xl">{community.blurb}</p>
        <div className="flex flex-wrap gap-3 mt-6">
          <Button asChild className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
            <Link href="/signup">Join this community</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/connections">Connect with members</Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        {tiles.map((t) => (
          <Card key={t.title}>
            <CardContent className="p-6">
              <t.icon className="h-8 w-8 text-[var(--terracotta)] mb-3" />
              <h2 className="text-lg font-semibold text-[var(--clay)] mb-2">{t.title}</h2>
              <p className="text-sm text-[var(--clay-600)] mb-4">{t.body}</p>
              <Button asChild variant="outline" size="sm">
                <Link href={t.href}>
                  {t.cta}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  )
}
