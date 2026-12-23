import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Users,
  Briefcase,
  Calendar,
  Sparkles,
  Heart,
  Globe,
  Shield,
  Zap,
} from 'lucide-react'

export const metadata = {
  title: 'About — Join Jamii',
  description:
    'Join Jamii is the home for the African & Caribbean diaspora: jobs, events, services, and community — wherever you are in the world.',
}

const features = [
  {
    icon: Users,
    title: 'Find your people',
    body: 'Join country and heritage communities, make connections, and meet diaspora members near you.',
  },
  {
    icon: Briefcase,
    title: 'Work & hire',
    body: 'Post diaspora-friendly jobs, find roles with sponsors who understand your background, and list professional services.',
  },
  {
    icon: Calendar,
    title: 'Gather together',
    body: 'Discover and host cultural events, networking nights, galas, and workshops — in person or virtual.',
  },
  {
    icon: Sparkles,
    title: 'Lift each other up',
    body: 'Share stories, ask questions in the forums, and invite friends and family into the community.',
  },
]

const values = [
  {
    icon: Globe,
    title: 'Pan-diaspora',
    body: 'We represent the full African & Caribbean diaspora — not one country, not one city. Everyone belongs.',
  },
  {
    icon: Heart,
    title: 'Built by diaspora',
    body: 'Every feature is designed by people who have lived the diaspora experience — the moves, the paperwork, the longing for home.',
  },
  {
    icon: Shield,
    title: 'Safe & verified',
    body: 'Verified profiles, community moderation, and invite-based growth keep the space trustworthy.',
  },
  {
    icon: Zap,
    title: 'Built for action',
    body: 'We focus on the things that move lives forward: jobs, housing, services, events, and real connections.',
  },
]

export default function AboutPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      <section className="text-center mb-16">
        <h1 className="text-display text-4xl md:text-5xl font-bold text-[var(--clay)] mb-4">
          For the diaspora, by the diaspora
        </h1>
        <p className="text-lg text-[var(--clay-600)] max-w-2xl mx-auto">
          Join Jamii is the home for the African & Caribbean diaspora — a place to find
          your people, grow your career, share your culture, and build a home away from home,
          wherever you are in the world.
        </p>
        <div className="flex flex-wrap justify-center gap-3 mt-8">
          <Button asChild className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
            <Link href="/signup">Create your profile</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/communities">Explore communities</Link>
          </Button>
        </div>
      </section>

      <section className="mb-16 rounded-2xl bg-[var(--clay-50)] border border-[var(--clay-200)] px-6 py-10 text-center">
        <h2 className="text-display text-2xl font-bold text-[var(--clay)] mb-4">What does &ldquo;Jamii&rdquo; mean?</h2>
        <p className="text-lg text-[var(--clay-700)] max-w-2xl mx-auto">
          <span className="font-semibold">Jamii</span> (jah&middot;mee&middot;ee) is Swahili for family and
          community: the people you belong to.
        </p>
        <p className="mt-4 text-[var(--clay-600)] max-w-2xl mx-auto leading-relaxed">
          Across East Africa it means the aunties, uncles, neighbours and friends who show up for you,
          not only the people you&rsquo;re related to. We chose it because that&rsquo;s what so many of
          us miss when we move abroad, and what we want every member to find here, whether their roots
          are in Lagos, Nairobi, Accra, Harare or Kingston. Family, away from home.
        </p>
      </section>

      <section className="mb-16">
        <h2 className="text-display text-2xl font-bold text-[var(--clay)] mb-8 text-center">
          What you can do here
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          {features.map((f) => (
            <Card key={f.title}>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <f.icon className="h-5 w-5 mr-3 text-[var(--terracotta)]" />
                  {f.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-[var(--clay-600)]">{f.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mb-16">
        <h2 className="text-display text-2xl font-bold text-[var(--clay)] mb-8 text-center">
          What we stand for
        </h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {values.map((v) => (
            <Card key={v.title}>
              <CardContent className="pt-6">
                <v.icon className="h-8 w-8 text-[var(--terracotta)] mb-3" />
                <h3 className="font-semibold text-[var(--clay)] mb-2">{v.title}</h3>
                <p className="text-sm text-[var(--clay-600)]">{v.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mb-16">
        <h2 className="text-display text-2xl font-bold text-[var(--clay)] mb-8 text-center">
          How it works
        </h2>
        <ol className="space-y-6 max-w-3xl mx-auto">
          <li className="flex gap-4">
            <span className="flex-shrink-0 w-8 h-8 rounded-full bg-[var(--terracotta)] text-white flex items-center justify-center font-bold">
              1
            </span>
            <div>
              <h3 className="font-semibold text-[var(--clay)] mb-1">Create your profile</h3>
              <p className="text-[var(--clay-600)]">
                Sign up, add your heritage, location, profession, and what you're looking
                for — connections, a job, a service, or your community.
              </p>
            </div>
          </li>
          <li className="flex gap-4">
            <span className="flex-shrink-0 w-8 h-8 rounded-full bg-[var(--terracotta)] text-white flex items-center justify-center font-bold">
              2
            </span>
            <div>
              <h3 className="font-semibold text-[var(--clay)] mb-1">Join your communities</h3>
              <p className="text-[var(--clay-600)]">
                Follow your country and heritage communities to see relevant posts, events, jobs,
                and services in your feed.
              </p>
            </div>
          </li>
          <li className="flex gap-4">
            <span className="flex-shrink-0 w-8 h-8 rounded-full bg-[var(--terracotta)] text-white flex items-center justify-center font-bold">
              3
            </span>
            <div>
              <h3 className="font-semibold text-[var(--clay)] mb-1">Connect, post, and grow</h3>
              <p className="text-[var(--clay-600)]">
                Make connections, share posts, list services, post jobs, host events, and invite
                friends and family via WhatsApp.
              </p>
            </div>
          </li>
        </ol>
      </section>

      <section className="text-center bg-[var(--clay-50)] rounded-2xl p-10">
        <h2 className="text-display text-2xl font-bold text-[var(--clay)] mb-3">
          Ready to join the community?
        </h2>
        <p className="text-[var(--clay-600)] mb-6 max-w-xl mx-auto">
          It's free to join. Bring a friend, bring your whole community.
        </p>
        <Button asChild size="lg" className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
          <Link href="/signup">Get started</Link>
        </Button>
      </section>
    </div>
  )
}
