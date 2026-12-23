import { surfaces } from '@/lib/surfaces'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowRight } from 'lucide-react'
import CommunityStrip from '@/components/landing/CommunityStrip'
import { HometownStrands, StrandBand } from '@/components/brand/Strands'

const ukCities = ['London', 'Birmingham', 'Manchester', 'Bristol', 'Leeds', 'Edinburgh']

// Describes what members can do, never invented activity:
// UK consumer law (DMCC Act 2024) bars presenting invented activity or reviews as real.
const features = [
  {
    title: 'Forums and advice',
    body: 'Visa questions, school recommendations, sending money home, tax, and where to get your hair done in South London.',
    href: '/forums',
    surface: surfaces.sand,
    cta: 'Read the forums',
  },
  {
    title: 'Events that feel like home',
    body: 'Food nights, watch parties, community gatherings and professional meetups, sorted by your city.',
    href: '/events',
    surface: surfaces.gold,
    cta: 'See what’s on',
  },
  {
    title: 'Services from people who get it',
    body: 'Immigration lawyers, accountants, driving instructors and hairdressers from the diaspora.',
    href: '/services',
    surface: surfaces.forest,
    cta: 'Find a service',
  },
  {
    title: 'Diaspora-friendly jobs',
    body: 'Employers who understand visa sponsorship and value international experience.',
    href: '/jobs',
    surface: surfaces.terracotta,
    cta: 'Browse jobs',
  },
]

const primaryButton =
  'h-12 rounded-lg bg-[var(--terracotta)] px-6 text-base text-white hover:bg-[var(--terracotta-dark)]'
const secondaryButton =
  'h-12 rounded-lg border border-white/15 bg-white/5 px-6 text-base text-white hover:bg-white/10'
const textLink =
  'inline-flex items-center gap-2 font-medium text-[var(--terracotta)] transition-colors hover:text-[var(--terracotta-dark)]'

export default function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="overflow-hidden bg-[var(--clay)] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-12 sm:py-16 lg:min-h-[min(calc(100svh-56px),800px)] lg:grid-cols-[5fr_6fr] lg:gap-16">
          <div>
            <h1 className="text-display text-[40px] leading-[1.05] sm:text-6xl xl:text-7xl">
              Your people are already here
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-[var(--clay-300)]">
              Find people from your hometown, your university or your field who live in your city now.
              Join Jamii is for every African and Caribbean community in the diaspora.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button className={primaryButton} asChild>
                <Link href="/signup">Join your community</Link>
              </Button>
              <Button className={secondaryButton} asChild>
                <Link href="/events">Browse what&rsquo;s happening</Link>
              </Button>
            </div>
          </div>
          <HometownStrands />
        </div>
      </section>

      {/* What jamii means */}
      <section className="bg-[var(--gold-bright)] py-16 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 lg:grid-cols-[5fr_6fr] lg:gap-16">
          <div>
            <h2 className="text-display text-6xl text-[var(--clay)] lg:text-8xl">jamii</h2>
            <p className="mt-4 text-[var(--clay-800)]">jah-mee-ee, Swahili noun</p>
          </div>
          <div className="lg:pt-4">
            <p className="text-2xl leading-snug text-[var(--clay)] lg:text-3xl lg:leading-snug">
              Family. Community. The people you belong to.
            </p>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--clay-800)]">
              In Swahili, your jamii is more than the people you&rsquo;re related to. It&rsquo;s the
              aunties, uncles, neighbours and friends who show up for you. Join Jamii brings that
              feeling to everyone in the African and Caribbean diaspora, wherever you&rsquo;ve landed.
              It&rsquo;s family, away from home.
            </p>
          </div>
        </div>
      </section>

      {/* Communities */}
      <section className="bg-[var(--clay-50)] py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <h2 className="text-display text-3xl text-[var(--clay)] sm:text-4xl">Find your community</h2>
            <Link href="/communities" className={textLink}>
              About each community
            </Link>
          </div>
          <CommunityStrip />
        </div>
      </section>

      {/* What you can do: finding people leads, everything else supports it */}
      <section className="bg-[var(--clay-100)] py-16 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-4 px-6 lg:grid-cols-[5fr_6fr] lg:gap-6">
          <div className="flex flex-col overflow-hidden rounded-2xl bg-[var(--brown)] text-white">
            <div className="flex flex-1 flex-col justify-center p-8 lg:p-12">
              <h2 className="text-display text-4xl lg:text-5xl">Start with people, the rest follows</h2>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-[var(--clay-200)]">
                Connect with people from your country, your city back home or your field, whether you
                just arrived or you&rsquo;ve been here for years. Mentors, flatmates, football
                teammates, business partners.
              </p>
              <Button className={`${primaryButton} mt-8 self-start has-[>svg]:px-6`} asChild>
                <Link href="/connections">
                  Start connecting <ArrowRight className="size-[18px]" />
                </Link>
              </Button>
            </div>
            <StrandBand />
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:gap-6">
            {features.map((f) => (
              <li key={f.href}>
                <Link
                  href={f.href}
                  className={`group flex h-full flex-col rounded-2xl p-6 lg:min-h-64 ${f.surface}`}
                >
                  <h3 className="text-display text-2xl">{f.title}</h3>
                  <p className="mt-3 leading-relaxed">{f.body}</p>
                  <span className="mt-auto pt-6 font-medium underline-offset-4 group-hover:underline">
                    {f.cta}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* UK cities */}
      <section className="bg-[var(--forest)] py-16 text-white lg:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="text-display text-3xl sm:text-4xl">
            Across the UK first, then beyond
          </h2>
          <p className="mt-4 max-w-xl text-lg text-[var(--clay-100)]">
            Community is local. We&rsquo;re launching in the UK, with the US and Europe to follow.
          </p>
          <ul className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
            {ukCities.map((city) => (
              <li key={city}>
                <Link
                  href={`/search?q=${encodeURIComponent(city)}`}
                  className="flex items-baseline justify-between rounded-xl bg-[var(--forest-dark)] px-5 py-6 transition-colors hover:bg-[var(--terracotta)]"
                >
                  <span className="text-display text-xl sm:text-3xl">{city}</span>
                  <span className="hidden text-sm text-[var(--clay-200)] sm:inline">Find members</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Testimonials removed before launch: add back only real quotes from members who agreed to be quoted. */}

      {/* Closing call to action */}
      <section className="bg-[var(--clay)] text-white">
        <StrandBand />
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-16 lg:flex-row lg:items-end lg:justify-between lg:py-24">
          <div>
            <h2 className="text-display text-4xl sm:text-5xl">Home is where your people are</h2>
            <p className="mt-4 max-w-xl text-lg text-[var(--clay-300)]">
              Join people building lives far from home, together. It&rsquo;s free to join.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <Button className={primaryButton} asChild>
              <Link href="/signup">Create your profile</Link>
            </Button>
            <Button className={secondaryButton} asChild>
              <Link href="/about">How it works</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
