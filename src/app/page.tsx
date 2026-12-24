import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Briefcase, Calendar, Handshake, MapPin, MessageSquare, Users } from 'lucide-react'
import CommunityStrip from '@/components/landing/CommunityStrip'
import Flag from '@/components/landing/Flag'
import PeoplePictures from '@/components/landing/PeoplePictures'
import { communities } from '@/lib/communities-data'
import parkBraai from '@/assets/home/park-braai.jpg'
import street from '@/assets/home/street.jpg'

const cities = ['London', 'Birmingham', 'New York', 'Atlanta', 'Paris', 'Amsterdam']

// Illustrative examples of what members use Jamii for. Not real activity:
// UK consumer law (DMCC Act 2024) bars presenting invented activity or reviews as real.
const thingsToDo = [
  { flagCode: 'NG', text: 'Find people from your hometown who now live in your city' },
  { flagCode: 'GH', text: 'See events near you, from food nights to networking' },
  { flagCode: 'JM', text: 'Ask the forums where to get your hair done near you' },
  { flagCode: 'KE', text: 'New in town? Say hello and meet people near you' },
]

const features = [
  {
    icon: MessageSquare,
    title: 'Forums and advice',
    text: 'Visa questions, school recommendations, sending money home, tax: the conversations that actually matter.',
    link: 'Join the conversation',
    href: '/forums',
    tile: 'bg-[var(--terracotta)]',
    ink: 'text-[var(--terracotta)]',
  },
  {
    icon: Calendar,
    title: 'Events that feel like home',
    text: 'Cultural nights, watch parties, community gatherings and professional meetups, sorted by your city.',
    link: 'See what’s on',
    href: '/events',
    tile: 'bg-[#9A5B00]',
    ink: 'text-[#9A5B00]',
  },
  {
    icon: Handshake,
    title: 'Services from your people',
    text: 'Immigration lawyers, accountants, driving instructors and hairdressers from the diaspora.',
    link: 'Find a service',
    href: '/services',
    tile: 'bg-[var(--forest)]',
    ink: 'text-[var(--forest)]',
  },
  {
    icon: Briefcase,
    title: 'Diaspora-friendly jobs',
    text: 'Employers who understand visa sponsorship and value international experience.',
    link: 'Browse opportunities',
    href: '/jobs',
    tile: 'bg-[var(--indigo)]',
    ink: 'text-[var(--indigo)]',
  },
]

const buttonStyles = {
  primary: 'bg-[var(--terracotta)] text-white hover:bg-[#A8370A]',
  gold: 'bg-[#F0A81C] text-[var(--clay)] hover:bg-[#F5B83D]',
  outline: 'border border-white/35 text-white hover:bg-white/10',
}

function ButtonLink({ href, look, children }: { href: string; look: keyof typeof buttonStyles; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-[10px] px-6 font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--clay)] ${buttonStyles[look]}`}
    >
      {children}
      {look !== 'outline' && <ArrowRight className="size-[18px]" aria-hidden />}
    </Link>
  )
}

const heading = 'text-display text-balance text-[clamp(30px,3.6vw,48px)]'
const container = 'mx-auto max-w-7xl px-6'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--clay)]">
      {/* Hero */}
      <section className="relative bg-[var(--clay)] text-white pattern-kente">
        <div
          className={`${container} grid items-center gap-16 pb-[clamp(120px,12vw,176px)] pt-[clamp(56px,7vw,104px)] lg:grid-cols-2`}
        >
          <div>
            <p className="mb-5 font-semibold text-[#F5B83D]">For the African and Caribbean diaspora</p>
            <h1 className="text-display text-balance text-[clamp(44px,5.4vw,80px)] leading-[1.02]">
              Your people are <span className="block text-[#F0642A]">already here.</span>
            </h1>
            <p className="mb-8 mt-6 max-w-[520px] text-lg leading-relaxed text-[var(--clay-300)]">
              Find people from your hometown, your university or your field, in your city. Share experiences,
              go to events and help each other settle.
            </p>
            <div className="flex flex-wrap gap-3.5">
              <ButtonLink href="/signup" look="primary">Join your community</ButtonLink>
              <ButtonLink href="/events" look="outline">Browse what’s happening</ButtonLink>
            </div>
          </div>

          <div>
            <Image
              src={parkBraai}
              alt="Friends and families at a park braai, with children chasing bubbles and a DJ playing"
              priority
              sizes="(min-width: 1280px) 584px, (min-width: 1024px) 45vw, 100vw"
              className="aspect-[3/2] w-full rounded-3xl object-cover"
            />
            <div className="relative -mt-7 ml-[clamp(0px,4vw,56px)] rounded-[18px] border border-[var(--umber-600)] bg-[var(--umber)] px-6 pb-2 pt-5 shadow-2xl">
              <h2 className="mb-3.5 text-lg font-semibold">What you can do here</h2>
              <ul>
                {thingsToDo.map((item) => (
                  <li
                    key={item.text}
                    className="flex items-center gap-3.5 border-t border-white/10 py-3 text-[15px] leading-snug text-[var(--clay-200)]"
                  >
                    <Flag code={item.flagCode} className="h-5 w-[30px]" />
                    {item.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Diagonal cut into the next section */}
        <div
          aria-hidden
          className="absolute inset-x-0 -bottom-px h-[clamp(36px,5vw,72px)] bg-[var(--paper)]"
          style={{ clipPath: 'polygon(0 100%, 100% 100%, 100% 0)' }}
        />
      </section>

      {/* What jamii means */}
      <section className={`${container} pb-[clamp(64px,8vw,112px)] pt-[clamp(56px,7vw,96px)] text-center`}>
        <h2 className="text-display text-[clamp(64px,9vw,128px)] font-extrabold leading-none">jamii</h2>
        <p className="mb-7 mt-6 text-[17px] italic text-[#6B625B]">jah-mee-ee, noun, Swahili</p>
        <p className="mx-auto mb-4 max-w-[760px] font-[family-name:var(--font-display)] text-[clamp(24px,2.6vw,34px)] font-medium leading-tight text-[var(--terracotta)]">
          Family. Community. The people you belong to.
        </p>
        <p className="mx-auto max-w-[680px] text-lg leading-relaxed text-[var(--clay-600)]">
          In Swahili, your jamii is more than the people you’re related to. It’s the aunties, uncles,
          neighbours and friends who show up for you. Join Jamii brings that feeling to everyone in the
          African and Caribbean diaspora, wherever you’ve landed. It’s family, away from home.
        </p>
      </section>

      {/* Communities */}
      <section className="bg-[var(--sand)]">
        <div className={`${container} py-[clamp(56px,6vw,88px)]`}>
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 className={heading}>Find your community</h2>
            <p className="text-[var(--clay-600)]">{communities.length} diaspora communities and growing</p>
          </div>
          <CommunityStrip />
        </div>
      </section>

      {/* What you get */}
      <section className={`${container} py-[clamp(64px,8vw,112px)]`}>
        <h2 className={heading}>
          Everything the diaspora needs, <span className="text-[var(--terracotta)]">in one place.</span>
        </h2>
        <p className="mb-10 mt-3.5 text-lg text-[var(--clay-600)]">
          Built by diaspora, for diaspora. Not another generic job board.
        </p>

        <article className="mb-5 grid overflow-hidden rounded-3xl bg-[var(--clay)] text-white lg:grid-cols-2">
          <div className="flex flex-col items-start justify-center p-[clamp(28px,4vw,56px)]">
            <Users className="size-9 text-[#F5B83D]" aria-hidden />
            <h3 className="mb-3 mt-5 text-[clamp(28px,3vw,40px)] font-semibold leading-tight">Find your people</h3>
            <p className="mb-6 max-w-[460px] text-lg leading-relaxed text-[var(--clay-300)]">
              Connect with people from your country, your city back home, or your field. Mentors, flatmates,
              football teammates, business partners.
            </p>
            <ButtonLink href="/connections" look="gold">Start connecting</ButtonLink>
          </div>
          <PeoplePictures />
        </article>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, ...feature }) => (
            <article
              key={feature.href}
              className="flex flex-col rounded-[20px] border border-[var(--sand-300)] bg-white p-7 shadow-sm"
            >
              <span className={`grid size-12 place-items-center rounded-[14px] text-white ${feature.tile}`}>
                <Icon className="size-6" aria-hidden />
              </span>
              <h3 className="mb-2 mt-5 text-[22px] font-semibold leading-tight">{feature.title}</h3>
              <p className="mb-3.5 leading-normal text-[var(--clay-600)]">{feature.text}</p>
              <Link
                href={feature.href}
                className={`mt-auto inline-flex min-h-11 items-center gap-2 self-start text-[15px] font-semibold hover:underline ${feature.ink}`}
              >
                {feature.link} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* Cities. Join Jamii is not UK-only, so keep this mixed. */}
      <section className="bg-[var(--sand)] pattern-kente">
        <div className={`${container} py-[clamp(56px,6vw,88px)]`}>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div>
              <h2 className={heading}>Across the UK, US, Europe, and beyond</h2>
              <p className="mt-3 text-lg text-[var(--clay-600)]">
                Community is local. Find people from home in the city you live in now.
              </p>
            </div>
            <Link
              href="/search"
              className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-[var(--terracotta)] hover:underline"
            >
              Find people near you <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {cities.map((city) => (
              <Link
                key={city}
                href={`/search?q=${encodeURIComponent(city)}`}
                className="flex flex-col items-center gap-1.5 rounded-[14px] border border-[var(--sand-300)] bg-white px-2.5 py-6 text-center transition-colors hover:border-[var(--terracotta)]"
              >
                <MapPin className="size-[22px] text-[var(--terracotta)]" aria-hidden />
                <strong className="font-[family-name:var(--font-display)] text-[19px] font-semibold">{city}</strong>
                <span className="text-sm text-[#6B625B]">Find members</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials removed before launch: add back only real quotes from members who agreed to be quoted. */}

      {/* Closing call to action */}
      <section className="relative overflow-hidden bg-[var(--clay)] text-white">
        <Image src={street} alt="" fill sizes="100vw" className="object-cover" />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(20,15,12,.94)_0%,rgba(20,15,12,.78)_48%,rgba(20,15,12,.15)_100%)]"
        />
        <div className={`${container} relative py-[clamp(88px,10vw,152px)]`}>
          <h2 className="text-display max-w-[620px] text-balance text-[clamp(38px,5vw,68px)]">
            Home is where your people are.
          </h2>
          <p className="mb-8 mt-5 max-w-[480px] text-lg leading-relaxed text-[var(--clay-200)]">
            Join people building lives far from home, together. It’s free to join.
          </p>
          <div className="flex flex-wrap gap-3.5">
            <ButtonLink href="/signup" look="primary">Create your profile</ButtonLink>
            <ButtonLink href="/about" look="outline">Learn how it works</ButtonLink>
          </div>
        </div>
      </section>
    </div>
  )
}
