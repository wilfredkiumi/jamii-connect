'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle2, Circle, ShieldCheck } from 'lucide-react'
import { useTrust } from '@/hooks/use-trust'

function Step({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      {done ? (
        <CheckCircle2 className="h-4 w-4 mt-0.5 text-green-600 shrink-0" />
      ) : (
        <Circle className="h-4 w-4 mt-0.5 text-[var(--clay-300)] shrink-0" />
      )}
      <span className={done ? 'text-muted-foreground line-through' : ''}>{children}</span>
    </li>
  )
}

/**
 * Shown to new members until they're trusted: what they can do now, and the
 * steps that unlock posting, listings and notes with connection requests.
 */
export default function TrustCard() {
  const { trust } = useTrust()
  if (!trust || (trust.trusted && trust.can_list)) return null

  // Trusted, but listings need a mobile number from where they live now.
  if (trust.trusted) {
    if (!trust.phone_available) return null
    return (
      <Card className="border-[var(--gold)]">
        <CardContent className="pt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            To post jobs, services or events, verify the mobile number you use in the country you live in now.
          </p>
          <Button asChild size="sm" className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
            <Link href="/verify-phone">Verify my number</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  // Living back home: they can browse and connect, but posting is for the diaspora.
  if (trust.lives_in_home_country) {
    return (
      <Card className="border-[var(--gold)]">
        <CardContent className="pt-6 space-y-1">
          <p className="font-medium flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--gold)]" /> Posting is for members living in the diaspora
          </p>
          <p className="text-sm text-muted-foreground">
            Your profile says you live in an African or Caribbean country, so you can browse, connect and RSVP, but not
            post or list. Moved abroad? <Link href="/profile" className="text-[var(--terracotta)] underline">Update where you live</Link>{' '}
            and verify your local mobile number.
          </p>
        </CardContent>
      </Card>
    )
  }

  const unlockDate = trust.unlocks_at
    ? new Date(trust.unlocks_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
    : null

  return (
    <Card className="border-[var(--gold)]">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <ShieldCheck className="h-5 w-5 text-[var(--gold)]" />
          Unlock your account
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          To keep Join Jamii safe and for the diaspora, new members can browse, connect, RSVP and say hello in
          Introductions straight away. Posting elsewhere, listing jobs, services and events, and adding notes to connection
          requests unlock when:
        </p>
        <ul className="space-y-2">
          <Step done={trust.residence_set}>
            You add the country you live in now{' '}
            {!trust.residence_set && <Link href="/profile" className="text-[var(--terracotta)] underline">Add it</Link>}
          </Step>
          {trust.phone_required && (
            <Step done={trust.phone_verified}>
              You verify your mobile number{' '}
              {!trust.phone_verified && trust.phone_available && (
                <Link href="/verify-phone" className="text-[var(--terracotta)] underline">Verify now</Link>
              )}
            </Step>
          )}
          {trust.needs_vouch ? (
            <Step done={trust.vouched}>A member who knows you vouches for you from your profile</Step>
          ) : (
            <Step done={trust.vouched}>
              A member vouches for you, <strong>or</strong> you connect with {trust.connections_needed} members (
              {trust.connections}/{trust.connections_needed}){unlockDate ? `, or wait until ${unlockDate}` : ''}
            </Step>
          )}
        </ul>
        <p className="text-xs text-muted-foreground">
          Jobs, services and events also need a mobile number from the country you live in now.
        </p>
        <div className="flex flex-wrap gap-2">
          {trust.phone_required && !trust.phone_verified && trust.phone_available && (
            <Button asChild size="sm" className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
              <Link href="/verify-phone">Verify my number</Link>
            </Button>
          )}
          <Button asChild size="sm" variant="outline">
            <Link href="/connections">Find people you know</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
