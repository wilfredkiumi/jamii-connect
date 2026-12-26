const KEY = 'jamii:signup-news'
const MAX_AGE = 30 * 24 * 60 * 60 * 1000

/**
 * Keeps a yes to news emails from sign-up until the first signed-in moment,
 * like the countries in pending-countries. It holds the address it was given
 * for, so on a shared computer it can never opt in someone else.
 */
export function rememberSignupNews(email: string, wanted: boolean) {
  try {
    if (wanted) localStorage.setItem(KEY, JSON.stringify({ email: email.trim().toLowerCase(), at: Date.now() }))
    else localStorage.removeItem(KEY)
  } catch {
    // Storage blocked (private mode): they can turn it on in their settings.
  }
}

/** Saves that yes. Call after sign-in with the address the member signed in with. */
export async function applyPendingNews(email: string) {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return
    const pending = JSON.parse(raw) as { email?: string; at?: number }
    if (!pending.at || Date.now() - pending.at > MAX_AGE) return localStorage.removeItem(KEY)
    if (pending.email !== email.trim().toLowerCase()) return
    const res = await fetch('/api/me/news', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscribed: true, source: 'signup_web' }),
    })
    if (res.ok) localStorage.removeItem(KEY)
  } catch {
    // Network error: keep it and try again on the next sign-in.
  }
}
