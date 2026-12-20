import { LISTING_COUNTRIES } from '@jamii/validation'

/**
 * Countries for the "Where do you live?" picker: diaspora hubs first, then the
 * rest. Same list the listing forms use.
 */
export const RESIDENCE_COUNTRIES: readonly string[] = LISTING_COUNTRIES

/**
 * Countries for the "Where are you from?" picker: African and Caribbean
 * countries first, then the diaspora hubs (some members were born there).
 */
export const ORIGIN_COUNTRIES: readonly string[] = (() => {
  const firstHome = LISTING_COUNTRIES.indexOf('Nigeria')
  return [...LISTING_COUNTRIES.slice(firstHome), ...LISTING_COUNTRIES.slice(0, firstHome)]
})()

export interface PendingCountries {
  country?: string
  heritage?: string
}

const KEY = 'jamii:signup-countries'

/**
 * Keeps the countries picked at sign-up until the first signed-in moment.
 * Sign-up always waits on email verification, and the profile row is only
 * created at first sign-in, so they can't be saved straight away.
 */
export function rememberSignupCountries(values: PendingCountries) {
  if (!values.country && !values.heritage) return
  try {
    localStorage.setItem(KEY, JSON.stringify(values))
  } catch {
    // Storage blocked (private mode): the member can add them on their profile.
  }
}

/**
 * Saves remembered sign-up countries onto the profile, filling only fields the
 * member hasn't already set. Call after sign-in, next to claimPendingInvitation.
 */
export async function applyPendingCountries() {
  let pending: PendingCountries | null = null
  try {
    const raw = localStorage.getItem(KEY)
    pending = raw ? (JSON.parse(raw) as PendingCountries) : null
  } catch {
    return
  }
  if (!pending) return

  try {
    const res = await fetch('/api/profile', { credentials: 'same-origin' })
    if (!res.ok) return
    const profile = (await res.json()) as { country: string | null; heritage_countries: string[] | null }

    const updates: Record<string, unknown> = {}
    if (pending.country && !profile.country) updates.country = pending.country
    if (pending.heritage && !profile.heritage_countries?.length) updates.heritage_countries = [pending.heritage]

    if (Object.keys(updates).length > 0) {
      const saved = await fetch('/api/profile', {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })
      if (saved.status >= 500) return // keep them and try again next sign-in
    }
    localStorage.removeItem(KEY)
  } catch {
    // Network error: keep them and try again on the next sign-in.
  }
}
