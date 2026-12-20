'use client'

import { AlertTriangle } from 'lucide-react'
import { getCountryCode } from '@jamii/validation'
import { isHomeCountry } from '@/lib/trust/config'

/** True when the member says they live in an African or Caribbean country. */
export function livesInHomeCountry(country: string | null | undefined): boolean {
  return isHomeCountry(getCountryCode(country))
}

/** Shown under "where do you live" when the answer is a home country. */
export function ResidenceWarning({ country }: { country: string | null | undefined }) {
  if (!country || !livesInHomeCountry(country)) return null
  return (
    <p role="alert" className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-2">
      <AlertTriangle className="h-4 w-4 shrink-0" />
      <span>
        Join Jamii is for Africans and Caribbeans living abroad. Members living in {country} can browse and connect, but
        can’t post, list jobs, services or events, or sell.
      </span>
    </p>
  )
}

/** The rules up front, on sign-up. */
export function DiasporaRulesNotice() {
  return (
    <div className="rounded-md border border-[var(--gold)] bg-[var(--clay-50)] p-3 text-sm text-[var(--clay-800)] space-y-1">
      <p className="font-medium">Join Jamii is for the African and Caribbean diaspora.</p>
      <p className="text-xs text-[var(--clay-600)]">
        To post or list anything you’ll verify a mobile number from the country you live in now, and a member may need to
        vouch for you. Accounts set up to sell to the diaspora from back home are removed.
      </p>
    </div>
  )
}
