import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Button } from '@/components/ui/button'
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
      body: `Find ${community.name} diaspora members around the world.`,
      href: `/search?country=${encodeURIComponent(heritageQuery)}`,
      cta: 'Browse members',
    },
    {
      title: 'Events',
      body: `Cultural, networking and social events from the ${community.name} community.`,
      href: `/events?country=${encodeURIComponent(heritageQuery)}`,
      cta: 'See events',
    },
    {
      title: 'Jobs',
      body: 'Roles with employers who value international experience.',
      href: `/jobs?country=${encodeURIComponent(heritageQuery)}`,
      cta: 'View jobs',
    },
    {
      title: 'Services',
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

      <section className="mb-12 mt-6 max-w-3xl">
        <h1 className="text-display flex items-center gap-4 text-4xl text-[var(--clay)] sm:text-5xl">
          <CountryFlag country={community.heritage[0]} className="h-6 w-9 rounded-[4px] sm:h-8 sm:w-12" />
          {community.name} diaspora
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-[var(--clay-600)]">{community.blurb}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/signup">Join this community</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/connections">Connect with members</Link>
          </Button>
        </div>
      </section>

      <ul className="grid gap-x-8 sm:grid-cols-2">
        {tiles.map((t) => (
          <li key={t.title} className="border-t border-[var(--clay-200)] py-6">
            <h2 className="text-display text-2xl text-[var(--clay)]">{t.title}</h2>
            <p className="mt-2 text-[var(--clay-600)]">{t.body}</p>
            <Link
              href={t.href}
              className="mt-4 inline-block font-medium text-[var(--terracotta)] transition-colors hover:text-[var(--terracotta-dark)]"
            >
              {t.cta}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
