import Link from 'next/link'

export const metadata = {
  title: 'Child safety standards — Join Jamii',
  description:
    'Join Jamii prohibits child sexual abuse and exploitation. How we prevent it, how to report it, and who to contact.',
}

const link = 'text-[var(--terracotta)] hover:underline'
const lastUpdated = '28 December 2026'

export default function ChildSafetyPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl prose prose-clay">
      <h1 className="text-display text-3xl font-bold text-[var(--clay)] mb-2">Child safety standards</h1>
      <p className="text-sm text-[var(--clay-500)] mb-8">Last updated: {lastUpdated}</p>

      <div className="space-y-6 text-[var(--clay-700)]">
        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">Zero tolerance</h2>
          <p>
            Join Jamii has zero tolerance for child sexual abuse and exploitation (CSAE), including
            child sexual abuse material (CSAM), grooming, sextortion and any content that sexualises
            children. This applies to the Join Jamii app on iOS and Android and to joinjamii.com.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">Who can use Join Jamii</h2>
          <p>
            Join Jamii is for adults and young people aged 16 and over, as set out in our{' '}
            <Link href="/terms" className={link}>Terms of Service</Link>. We remove accounts we believe
            belong to anyone younger.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">How we prevent abuse</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>New accounts can&apos;t post until they verify a mobile number and are vouched for by an existing member.</li>
            <li>Posts are screened automatically before they are published, and abusive content is blocked.</li>
            <li>Members can report any post, profile or listing, and block any member, in the app and on the website.</li>
            <li>Our team reviews reports within 24 hours, and treats anything involving a child as the highest priority.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">What we do when we find it</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Remove the content and permanently ban the account.</li>
            <li>Report child sexual abuse material to the National Crime Agency (NCA) in the UK, the National Center for Missing &amp; Exploited Children (NCMEC) and other authorities as the law requires.</li>
            <li>Keep the evidence securely, for as long as the authorities need it, and cooperate with law enforcement.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">How to report</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>In the app: tap the &hellip; menu on a post, or Report on a profile or listing.</li>
            <li>
              By email:{' '}
              <a href="mailto:support@joinjamii.com" className={link}>support@joinjamii.com</a>.
            </li>
            <li>
              If a child is in immediate danger, call 999 in the UK or your local emergency number.
              You can also report to the{' '}
              <a href="https://www.ceop.police.uk/Safety-Centre/" className={link}>CEOP Safety Centre</a>{' '}
              or the <a href="https://report.iwf.org.uk/" className={link}>Internet Watch Foundation</a>.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">Child safety contact</h2>
          <p>
            Our designated child safety contact can be reached at{' '}
            <a href="mailto:support@joinjamii.com" className={link}>support@joinjamii.com</a>.
            They are responsible for our CSAE policies and our compliance with child safety laws.
          </p>
        </section>
      </div>
    </div>
  )
}
