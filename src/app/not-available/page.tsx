import Link from 'next/link'

export const metadata = { title: 'Join Jamii · Invite only here', robots: { index: false } }

/** Shown instead of sign-up in home countries when GEO_POLICY=block. */
export default function NotAvailablePage() {
  return (
    <div className="container mx-auto px-4 py-20 max-w-lg text-center space-y-4">
      <h1 className="text-3xl font-semibold text-[var(--clay)]">Join Jamii is for the diaspora</h1>
      <p className="text-muted-foreground">
        We’re a home away from home for African and Caribbean families living abroad, so sign-up isn’t open where you are
        right now. If you live abroad and you’re visiting, ask a member for their invite link, or sign up when you’re back.
      </p>
      <p className="text-muted-foreground">Already a member? You can sign in from anywhere.</p>
      <div className="flex justify-center gap-6">
        <Link href="/login" className="text-[var(--terracotta)] underline">Sign in</Link>
        <Link href="/about" className="text-[var(--terracotta)] underline">About Join Jamii</Link>
      </div>
    </div>
  )
}
