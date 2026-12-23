import { surfaces } from '@/lib/surfaces'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { PageHeader, onDarkButton } from '@/components/layout/PageHeader'
import { StrandBand } from '@/components/brand/Strands'

export const metadata = {
  title: 'About — Join Jamii',
  description:
    'Join Jamii is the home for the African & Caribbean diaspora: jobs, events, services, and community — wherever you are in the world.',
}

const features = [
  {
    title: 'Find your people',
    body: 'Join country and heritage communities, make connections, and meet diaspora members near you.',
  },
  {
    title: 'Work and hire',
    body: 'Post diaspora-friendly jobs, find roles with sponsors who understand your background, and list professional services.',
  },
  {
    title: 'Gather together',
    body: 'Discover and host cultural events, networking nights, galas and workshops, in person or online.',
  },
  {
    title: 'Lift each other up',
    body: 'Share stories, ask questions in the forums, and invite friends and family into the community.',
  },
]

const values = [
  {
    title: 'Pan-diaspora',
    surface: surfaces.terracotta,
    body: 'We represent the full African and Caribbean diaspora, not one country and not one city. Everyone belongs.',
  },
  {
    title: 'Built by diaspora',
    surface: surfaces.gold,
    body: 'Every feature is designed by people who have lived the diaspora experience: the moves, the paperwork, the longing for home.',
  },
  {
    title: 'Safe and verified',
    surface: surfaces.forest,
    body: 'Verified profiles, community moderation and invite-based growth keep the space trustworthy.',
  },
  {
    title: 'Built for action',
    surface: surfaces.brown,
    body: 'We focus on the things that move lives forward: jobs, housing, services, events and real connections.',
  },
]

const steps = [
  {
    title: 'Create your profile',
    body: 'Sign up, then add your heritage, location, profession and what you’re looking for: connections, a job, a service or your community.',
  },
  {
    title: 'Join your communities',
    body: 'Follow your country and heritage communities to see relevant posts, events, jobs and services in your feed.',
  },
  {
    title: 'Connect and post',
    body: 'Make connections, share posts, list services, post jobs, host events, and invite friends and family on WhatsApp.',
  },
]

function Points({ items }: { items: { title: string; body: string; surface?: string }[] }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {items.map((i) => (
        <div key={i.title} className={`rounded-xl p-6 ${i.surface ?? surfaces.sand}`}>
          <dt className="text-lg font-medium">{i.title}</dt>
          <dd className="mt-2 leading-relaxed">{i.body}</dd>
        </div>
      ))}
    </dl>
  )
}

const row = 'grid gap-6 py-12 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:py-16'
const heading = 'text-display text-2xl text-[var(--clay)] sm:text-3xl'

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:py-16">
      <PageHeader
        title="For the diaspora, by the diaspora"
        description="Join Jamii is the home for the African and Caribbean diaspora: a place to find your people, grow your career, share your culture and build a home away from home, wherever you are in the world."
      >
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/signup">Create your profile</Link>
          </Button>
          <Button asChild size="lg" className={onDarkButton}>
            <Link href="/communities">Explore communities</Link>
          </Button>
        </div>
      </PageHeader>

      <section className={`${row} rounded-2xl bg-[var(--sand)] px-6 sm:px-10`}>
        <h2 className={heading}>What &ldquo;jamii&rdquo; means</h2>
        <div className="max-w-2xl">
          <p className="text-xl leading-relaxed text-[var(--clay)]">
            Jamii (jah-mee-ee) is Swahili for family and community: the people you belong to.
          </p>
          <p className="mt-4 text-lg leading-relaxed text-[var(--clay-700)]">
            Across East Africa it means the aunties, uncles, neighbours and friends who show up for
            you, not only the people you&rsquo;re related to. We chose it because that&rsquo;s what
            so many of us miss when we move abroad, and what we want every member to find here,
            whether their roots are in Lagos, Nairobi, Accra, Harare or Kingston. Family, away from
            home.
          </p>
        </div>
      </section>

      <section className={row}>
        <h2 className={heading}>What you can do here</h2>
        <Points items={features} />
      </section>

      <section className={row}>
        <h2 className={heading}>What we stand for</h2>
        <Points items={values} />
      </section>

      <section className={row}>
        <h2 className={heading}>How it works</h2>
        <ol>
          {steps.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[2rem_1fr] border-t border-[var(--clay-200)] py-6">
              <span className="text-lg tabular-nums text-[var(--terracotta)]">{i + 1}</span>
              <div>
                <h3 className="text-lg font-medium text-[var(--clay)]">{s.title}</h3>
                <p className="mt-2 max-w-2xl leading-relaxed text-[var(--clay-600)]">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="overflow-hidden rounded-2xl bg-[var(--clay)] text-white">
        <div className="flex flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-10">
          <div>
            <h2 className="text-display text-2xl sm:text-3xl">Bring a friend, bring your whole community</h2>
            <p className="mt-2 text-lg text-[var(--clay-300)]">It&rsquo;s free to join.</p>
          </div>
          <Button asChild size="lg">
            <Link href="/signup">Join Jamii</Link>
          </Button>
        </div>
        <StrandBand />
      </section>
    </div>
  )
}
