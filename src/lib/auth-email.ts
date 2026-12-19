/**
 * Carries the email address between the sign-up, verify, log-in and reset
 * pages in sessionStorage rather than the URL, so addresses don't end up in
 * browser history, server logs or analytics.
 */
const KEY = 'jamii:auth-email'

export function rememberAuthEmail(email: string) {
  try {
    sessionStorage.setItem(KEY, email.trim())
  } catch {
    // Storage blocked (private mode): the member just types it again.
  }
}

export function recallAuthEmail(): string {
  try {
    return sessionStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}
