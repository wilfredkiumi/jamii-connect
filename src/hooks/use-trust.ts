'use client'

import { useCallback, useEffect, useState } from 'react'

export interface TrustState {
  trusted: boolean
  phone_required: boolean
  phone_verified: boolean
  phone_available: boolean
  phone: string | null
  vouched: boolean
  needs_vouch: boolean
  residence_set: boolean
  lives_in_home_country: boolean
  connections: number
  connections_needed: number
  unlocks_at: string | null
  hint: string | null
  vouches_left: number | null
  /** Trusted and has a verified diaspora mobile: can post jobs, services and events. */
  can_list: boolean
}

let trustPromise: Promise<TrustState | null> | null = null

function loadTrust(fresh = false): Promise<TrustState | null> {
  if (!trustPromise || fresh) {
    trustPromise = fetch('/api/me/trust', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
  }
  return trustPromise
}

/** The signed-in member's trust status (null while loading or signed out). */
export function useTrust(): { trust: TrustState | null; reload: () => Promise<void> } {
  const [trust, setTrust] = useState<TrustState | null>(null)
  useEffect(() => {
    let alive = true
    loadTrust().then((t) => alive && setTrust(t))
    return () => {
      alive = false
    }
  }, [])
  const reload = useCallback(async () => setTrust(await loadTrust(true)), [])
  return { trust, reload }
}
