import { surfaces } from '@/lib/surfaces'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { PageHeader, onDarkButton } from '@/components/layout/PageHeader'
import { ArrowLeft } from 'lucide-react'
import { CountryFlag } from '@/components/ui/country-flag'
import { communities, getCommunityBySlug } from '@/lib/communities-data'

export const dynamic = 'force-dynamic'

export function generateStaticParams() {
  return communities.map((c) => ({ country: c.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ country: string }> }) {
  const { country } = await params
  const community = getCommunityBySlug(country)
  if (!community) return { title: 'Community not found — Join Jamii' }
  return {
    title: `${community.name} diaspora community — Join Jamii`,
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
      title: 'Members',
      surface: surfaces.sand,
      body: `Find ${community.name} diaspora members around the world.`,
      href: `/search?country=${encodeURIComponent(heritageQuery)}`,
      cta: 'Browse members',
    },
    {
      title: 'Events',
      surface: surfaces.gold,
      body: `Cultural, networking and social events from the ${community.name} community.`,
      href: `/events?country=${encodeURIComponent(heritageQuery)}`,
      cta: 'See events',
    },
    {
      title: 'Jobs',
      surface: surfaces.terracotta,
      body: 'Roles with employers who value international experience.',
      href: `/jobs?country=${encodeURIComponent(heritageQuery)}`,
      cta: 'View jobs',
    },
    {
      title: 'Services',
      surface: surfaces.forest,
      body: `Professional services offered by ${community.name} diaspora members.`,
      href: `/services?country=${encodeURIComponent(heritageQuery)}`,
      cta: 'Find services',
    },
  ]

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:py-16">
      <Link
        href="/communities"
        className="inline-flex items-center gap-2 text-sm text-[var(--clay-500)] transition-colors hover:text-[var(--terracotta)]"
      >
        <ArrowLeft className="size-4" /> All communities
      </Link>

      <div className="mt-6">
        <PageHeader
          title={
            <span className="flex items-center gap-4">
              <CountryFlag country={community.heritage[0]} className="h-6 w-9 rounded-[4px] sm:h-8 sm:w-12" />
              {community.name} diaspora
            </span>
          }
          description={community.blurb}
        >
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/signup">Join this community</Link>
            </Button>
            <Button asChild size="lg" className={onDarkButton}>
              <Link href="/connections">Connect with members</Link>
            </Button>
          </div>
        </PageHeader>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2">
        {tiles.map((t) => (
          <li key={t.title} className={`rounded-xl p-6 ${t.surface}`}>
            <h2 className="text-display text-2xl">{t.title}</h2>
            <p className="mt-2">{t.body}</p>
            <Link
              href={t.href}
              className="mt-4 inline-block font-medium underline underline-offset-4"
            >
              {t.cta}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
