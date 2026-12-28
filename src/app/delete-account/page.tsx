import Link from 'next/link'

export const metadata = {
  title: 'Delete your account — Join Jamii',
  description: 'How to delete your Join Jamii account and what happens to your data.',
}

const link = 'text-[var(--terracotta)] hover:underline'

export default function DeleteAccountPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl prose prose-clay">
      <h1 className="text-display text-3xl font-bold text-[var(--clay)] mb-2">Delete your Join Jamii account</h1>
      <p className="text-sm text-[var(--clay-500)] mb-8">
        You can delete your account yourself at any time, in the app or on the website.
      </p>

      <div className="space-y-6 text-[var(--clay-700)]">
        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">In the app</h2>
          <ol className="list-decimal pl-6 space-y-1">
            <li>Open Join Jamii and sign in.</li>
            <li>Tap <strong>Me</strong> at the bottom of the screen.</li>
            <li>Scroll down and tap <strong>Delete account</strong>, then confirm.</li>
          </ol>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">On the website</h2>
          <ol className="list-decimal pl-6 space-y-1">
            <li>Sign in at <Link href="/login" className={link}>joinjamii.com</Link>.</li>
            <li>Go to <Link href="/profile" className={link}>your profile</Link>.</li>
            <li>Under <strong>Delete your account</strong>, choose <strong>Delete account</strong> and confirm.</li>
          </ol>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">Can&apos;t sign in?</h2>
          <p>
            Email{' '}
            <a href="mailto:privacy@joinjamii.com" className={link}>privacy@joinjamii.com</a>{' '}
            from the address on your account and ask us to delete it. We&apos;ll confirm within 30 days,
            usually much sooner.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">What gets deleted</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Deleted straight away: your profile, photos, posts, listings, connections, saved items, blocks and sign-in.</li>
            <li>Kept but no longer linked to you: forum replies, so conversations still make sense.</li>
            <li>Kept for six years without your profile: payment records, as UK tax law requires.</li>
            <li>Kept for up to two years: messages you sent through our contact form.</li>
          </ul>
          <p className="mt-2">
            See our <Link href="/privacy" className={link}>Privacy Policy</Link> for more.
          </p>
        </section>
      </div>
    </div>
  )
}
