import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowRight, MapPin, Users, Briefcase, Calendar, Handshake } from 'lucide-react'
import CommunityStrip from '@/components/landing/CommunityStrip'
import { communities } from '@/lib/communities-data'

const ukCities = [
  { name: 'London' },
  { name: 'Birmingham' },
  { name: 'Manchester' },
  { name: 'Bristol' },
  { name: 'Leeds' },
  { name: 'Edinburgh' },
]

// Illustrative examples of what members use Jamii for. Not real activity:
// UK consumer law (DMCC Act 2024) bars presenting invented activity or reviews as real.
const recentActivity = [
  {
    type: 'connection',
    text: 'Connect with people from your hometown who now live in your city',
    community: '🌍',
  },
  {
    type: 'event',
    text: 'Find community events near you, from food nights to networking',
    community: '🇬🇭',
  },
  {
    type: 'forum',
    text: '"Best African hair salons in South London?" — ask the forums',
    community: '🇳🇬',
  },
  {
    type: 'welcome',
    text: 'New to London? Introduce yourself and meet people near you.',
    community: '🌍',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Hero — editorial, confident, warm */}
      <section className="relative overflow-hidden bg-[var(--clay)] text-[var(--clay-100)] pattern-kente">
        <div className="relative mx-auto max-w-7xl px-6 py-24 sm:py-32 lg:py-40">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left — Message */}
            <div>
              <p className="text-[var(--gold-light)] font-medium text-sm uppercase tracking-widest mb-6">
                For the African &amp; Caribbean diaspora
              </p>
              <h1 className="text-display text-4xl sm:text-5xl lg:text-6xl xl:text-7xl mb-6">
                Your people are
                <br />
                <span className="text-[var(--terracotta-light)]">already here.</span>
              </h1>
              <p className="text-lg text-[var(--clay-300)] max-w-lg mb-10 leading-relaxed">
                Find people from your hometown, your university, your field — in your city.
                Share experiences, attend events, help each other settle. One platform for every
                African and Caribbean diaspora community.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  size="lg"
                  className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white px-8 h-12 text-base font-semibold"
                  asChild
                >
                  <Link href="/signup">
                    Join your community
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  className="bg-transparent border border-[var(--clay-500)] text-white hover:bg-[var(--clay-700)] h-12 text-base shadow-none"
                  asChild
                >
                  <Link href="/events">Browse what&apos;s happening</Link>
                </Button>
              </div>
            </div>

            {/* Right — examples of what members do */}
            <div className="hidden lg:block">
              <div className="bg-[var(--clay-800)]/80 backdrop-blur-sm border border-[var(--clay-700)] rounded-2xl p-6">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-sm font-semibold text-[var(--clay-300)] uppercase tracking-wider">
                    What you can do here
                  </h3>
                </div>
                <div className="space-y-4">
                  {recentActivity.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 p-3 rounded-lg hover:bg-[var(--clay-700)]/50 transition-colors"
                    >
                      <span className="text-xl flex-shrink-0 mt-0.5">{item.community}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-[var(--clay-200)] leading-snug">{item.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Diagonal cut at bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-[var(--clay-50)]" style={{ clipPath: 'polygon(0 100%, 100% 100%, 100% 0)' }} />
      </section>

      {/* What jamii means */}
      <section className="bg-white py-16 lg:py-20 border-b border-[var(--clay-200)]">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--clay-500)] mb-4">Why &ldquo;Jamii&rdquo;?</p>
          <p className="text-display text-4xl sm:text-5xl text-[var(--clay)]">
            jamii <span className="font-sans font-normal tracking-wide text-[var(--clay-400)] text-xl sm:text-2xl align-middle">/ jah · mee · ee /</span>
          </p>
          <p className="mt-3 text-sm text-[var(--clay-500)] italic">noun &middot; Swahili</p>
          <p className="mt-6 text-xl sm:text-2xl text-[var(--clay-700)] leading-snug">
            Family. Community. The people you belong to.
          </p>
          <p className="mt-6 text-[var(--clay-600)] leading-relaxed">
            In Swahili, your jamii is more than the people you&rsquo;re related to. It&rsquo;s the
            aunties, uncles, neighbours and friends who show up for you. Join Jamii brings that
            feeling to everyone in the African and Caribbean diaspora, wherever you&rsquo;ve landed.
            It&rsquo;s family, away from home.
          </p>
        </div>
      </section>

      {/* Communities strip */}
      <section className="bg-[var(--clay-50)] py-16 border-b border-[var(--clay-200)]">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-10">
            <h2 className="text-display text-2xl sm:text-3xl text-[var(--clay)]">
              Find your community
            </h2>
            <p className="text-[var(--clay-500)] text-sm mt-2 sm:mt-0">
              {communities.length} diaspora communities and growing
            </p>
          </div>
          <CommunityStrip />
        </div>
      </section>

      {/* What you get — asymmetric grid */}
      <section className="bg-white py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl mb-16">
            <h2 className="text-display text-3xl sm:text-4xl text-[var(--clay)] mb-4">
              Everything the diaspora needs,
              <br />
              <span className="text-[var(--terracotta)]">in one place.</span>
            </h2>
            <p className="text-[var(--clay-600)] text-lg">
              Built by diaspora, for diaspora. Not another generic job board.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Large card — Community Connection (primary feature) */}
            <div className="lg:col-span-2 group relative overflow-hidden rounded-2xl bg-[var(--clay)] p-8 lg:p-10 text-white">
              <div className="relative z-10">
                <Users className="h-8 w-8 text-[var(--gold-light)] mb-4" />
                <h3 className="text-display text-2xl mb-3">Find your people</h3>
                <p className="text-[var(--clay-300)] max-w-md mb-6">
                  Connect with people from your country, your city back home, or your field.
                  Whether you just arrived or you&apos;ve been here for years — your community is waiting.
                  Mentors, flatmates, football teammates, business partners.
                </p>
                <Link
                  href="/connections"
                  className="inline-flex items-center text-[var(--gold-light)] font-medium hover:text-[var(--gold)] transition-colors"
                >
                  Start connecting <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </div>
              <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--terracotta)]/10 rounded-full blur-3xl" />
            </div>

            {/* Forums & advice */}
            <div className="group rounded-2xl border border-[var(--clay-200)] p-8 hover:border-[var(--terracotta)]/30 hover:shadow-lg transition-all">
              <svg className="h-8 w-8 text-[var(--terracotta)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <h3 className="text-display text-xl mb-3 text-[var(--clay)]">Forums & advice</h3>
              <p className="text-[var(--clay-600)] text-sm mb-4">
                Visa questions, school recommendations, sending money home, tax advice — the conversations that actually matter.
              </p>
              <Link href="/forums" className="inline-flex items-center text-[var(--terracotta)] text-sm font-medium">
                Join the conversation <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Events */}
            <div className="group rounded-2xl border border-[var(--clay-200)] p-8 hover:border-[var(--terracotta)]/30 hover:shadow-lg transition-all">
              <Calendar className="h-8 w-8 text-[var(--gold)] mb-4" />
              <h3 className="text-display text-xl mb-3 text-[var(--clay)]">Events that feel like home</h3>
              <p className="text-[var(--clay-600)] text-sm mb-4">
                Cultural nights, sports watch parties, community gatherings, professional meetups. Sorted by your city.
              </p>
              <Link href="/events" className="inline-flex items-center text-[var(--gold)] text-sm font-medium">
                See what&apos;s on <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Services */}
            <div className="group rounded-2xl border border-[var(--clay-200)] p-8 hover:border-[var(--terracotta)]/30 hover:shadow-lg transition-all">
              <Handshake className="h-8 w-8 text-[var(--forest)] mb-4" />
              <h3 className="text-display text-xl mb-3 text-[var(--clay)]">Trusted services</h3>
              <p className="text-[var(--clay-600)] text-sm mb-4">
                Immigration lawyers, accountants, driving instructors, hairdressers — vetted by the community, not algorithms.
              </p>
              <Link href="/services" className="inline-flex items-center text-[var(--forest)] text-sm font-medium">
                Find a service <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Jobs — positioned as a bonus, not the focus */}
            <div className="group rounded-2xl border border-[var(--clay-200)] p-8 hover:border-[var(--terracotta)]/30 hover:shadow-lg transition-all">
              <Briefcase className="h-8 w-8 text-[var(--indigo)] mb-4" />
              <h3 className="text-display text-xl mb-3 text-[var(--clay)]">Diaspora-friendly jobs</h3>
              <p className="text-[var(--clay-600)] text-sm mb-4">
                Employers who understand visa sponsorship and value international experience. A job board that gets it.
              </p>
              <Link href="/jobs" className="inline-flex items-center text-[var(--indigo)] text-sm font-medium">
                Browse opportunities <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* UK Cities — location matters */}
      <section className="bg-[var(--clay-100)] py-20 pattern-kente">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <h2 className="text-display text-3xl sm:text-4xl text-[var(--clay)] mb-3">
                Across the UK — and beyond
              </h2>
              <p className="text-[var(--clay-600)] text-lg">
                Your city, your people. Community is local. Launching in the UK, with the US and Europe to follow.
              </p>
            </div>
            <Link
              href="/search"
              className="text-[var(--terracotta)] font-medium text-sm mt-4 md:mt-0 inline-flex items-center"
            >
              Find people near you <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {ukCities.map((city) => (
              <Link
                key={city.name}
                href={`/search?q=${encodeURIComponent(city.name)}`}
                className="group bg-white rounded-xl p-5 border border-[var(--clay-200)] hover:border-[var(--terracotta)]/40 hover:shadow-md transition-all text-center"
              >
                <MapPin className="h-5 w-5 text-[var(--terracotta)] mx-auto mb-2 group-hover:scale-110 transition-transform" />
                <div className="font-semibold text-[var(--clay)]">{city.name}</div>
                <div className="text-xs text-[var(--clay-500)] mt-1">Find members</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials removed before launch: add back only real quotes from members who agreed to be quoted. */}

      {/* CTA — bold, simple */}
      <section className="bg-[var(--clay)] text-white py-20 lg:py-28 relative overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[var(--terracotta)]/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-72 h-72 bg-[var(--gold)]/10 rounded-full blur-3xl" />

        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <h2 className="text-display text-3xl sm:text-4xl lg:text-5xl mb-6">
            Home is where your
            <br />
            people are.
          </h2>
          <p className="text-[var(--clay-300)] text-lg mb-10 max-w-xl mx-auto">
            Join diaspora community members building lives far from home, together.
            Free to join. Always will be.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white px-8 h-12 text-base font-semibold"
              asChild
            >
              <Link href="/signup">
                Create your profile
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              className="bg-transparent border border-[var(--clay-500)] text-white hover:bg-[var(--clay-700)] h-12 text-base shadow-none"
              asChild
            >
              <Link href="/about">Learn how it works</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
