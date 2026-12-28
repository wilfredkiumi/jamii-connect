export const metadata = {
  title: 'Privacy Policy — Join Jamii',
  description: 'How Join Jamii collects, uses, and protects your personal information.',
}

import { LEGAL_ENTITY } from '@/lib/legal'
import { CookieSettingsButton } from '@/components/analytics/CookieBanner'

const lastUpdated = '23 December 2026'

export default function PrivacyPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl prose prose-clay">
      <h1 className="text-display text-3xl font-bold text-[var(--clay)] mb-2">Privacy Policy</h1>
      <p className="text-sm text-[var(--clay-500)] mb-8">Last updated: {lastUpdated}</p>

      <div className="space-y-6 text-[var(--clay-700)]">
        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">1. Who we are</h2>
          <p>
            Join Jamii ("we", "us", "our") operates the
            Join Jamii platform at joinjamii.com, a community platform for the African
            and Caribbean diaspora. This policy explains how we collect, use, and protect your
            personal information.
          </p>
          {LEGAL_ENTITY.name && (
            <p className="mt-2">
              The data controller is {LEGAL_ENTITY.name}
              {LEGAL_ENTITY.companyNumber && <>, registered in England and Wales (company number {LEGAL_ENTITY.companyNumber})</>}
              {LEGAL_ENTITY.address && <>, {LEGAL_ENTITY.address}</>}
              .{LEGAL_ENTITY.icoNumber && <> ICO registration number: {LEGAL_ENTITY.icoNumber}.</>}
            </p>
          )}
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">2. Information we collect</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>
              <strong>Account information:</strong> name, email address, and authentication
              identifiers managed through AWS Cognito.
            </li>
            <li>
              <strong>Profile information:</strong> the details you choose to add to your
              profile — country of origin, the country you live in, location, profession, bio, photos, languages, interests, and
              contact links.
            </li>
            <li>
              <strong>Content you post:</strong> posts and their photos, comments, event listings, job listings,
              services, and forum contributions.
            </li>
            <li>
              <strong>Usage data:</strong> pages visited, interactions, and device/browser
              information collected through cookies and similar technologies.
            </li>
            <li>
              <strong>Payment data:</strong> when you make a purchase (such as a featured
              listing), payment processing is handled by Stripe. We do not store full card
              numbers on our servers.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">3. How we use your information</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>To provide and maintain the platform and your profile.</li>
            <li>To show you relevant content, events, jobs, and services.</li>
            <li>
              To enable connections between members. If your profile is public (the default),
              anyone can view it, including people who are not signed in and search engines. It
              shows your name, photo, profession, the country you live in, your country of origin,
              bio, skills and the links you add. Your email address and phone number are never
              shown. Gender is optional and only signed-in members can see it. Turn off
              &ldquo;Public profile&rdquo; in your profile settings to hide your profile.
            </li>
            <li>To process payments and prevent fraud.</li>
            <li>To send service notifications.</li>
            <li>
              To email you news and offers from Join Jamii, only if you say yes. We keep a record of
              when and where you agreed. You can stop at any time with the unsubscribe link in each
              email, or in your notification settings.
            </li>
            <li>To comply with legal obligations and enforce our terms.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">4. Lawful basis (UK GDPR)</h2>
          <p>
            We process personal data on the basis of contract performance, legitimate interests
            in operating and securing the platform, your consent, and legal compliance. You may
            withdraw consent at any time.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">5. Sharing your information</h2>
          <p>
            We share data with trusted service providers who help us operate the platform:
            AWS (authentication and photo storage), Stripe (payments), Neon (database hosting),
            Vercel (web hosting), Sentry (error and performance monitoring) and, only if you accept
            analytics, Google (Google Analytics). These providers process data on our behalf and under
            appropriate data processing agreements. We do not sell your personal data.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">6. International transfers</h2>
          <p>
            Your data may be processed outside the UK/EEA. We rely on appropriate safeguards such
            as Standard Contractual Clauses and UK International Data Transfer Agreements for
            such transfers.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">7. Your rights</h2>
          <p>You have the right to:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Access, correct, or delete your personal data.</li>
            <li>Restrict or object to processing.</li>
            <li>Port your data to another service.</li>
            <li>Withdraw consent at any time.</li>
            <li>Lodge a complaint with the ICO or your local data protection authority.</li>
          </ul>
          <p className="mt-2">
            You can download a copy of your data or delete your account yourself on your
            profile page on the website, or in the app under Me &rarr; Delete account (see{' '}
            <a href="/delete-account" className="text-[var(--terracotta)] hover:underline">
              how to delete your account
            </a>
            ). For anything else, email{' '}
            <a href="mailto:privacy@joinjamii.com" className="text-[var(--terracotta)] hover:underline">
              privacy@joinjamii.com
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">8. Data retention</h2>
          <p>
            We keep your data for as long as your account is active or as needed to provide our
            services. When you delete your account, your profile and content are removed
            straight away; forum replies remain but are no longer linked to you. Payment records
            are kept without your profile for six years, as UK tax law requires. Messages sent
            through our contact form are kept for up to two years.
          </p>
        </section>

        <section id="cookies" className="scroll-mt-24">
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">9. Cookies and app analytics</h2>
          <p>
            Essential cookies sign you in and keep your session secure. These do not need consent.
          </p>
          <p className="mt-2">
            If you accept, we also use Google Analytics cookies (named <code>_ga</code> and{' '}
            <code>_ga_</code> followed by an ID) to count visits and see which pages are useful.
            They last up to six months. Google receives the pages you view, your approximate
            location, and your device and browser type. We remove email addresses, search terms and
            member profile links from the page addresses we send. Nothing from Google Analytics
            loads unless you accept, and we ask again after six months.
          </p>
          <p className="mt-2">
            Our iOS and Android apps ask the same question. If you allow it, Google Analytics
            receives the screens you open, a random ID for the app on your phone, your approximate
            location, and your device type. It does not receive your name, or which member or
            listing you looked at. You can turn this off in the app under Me.
          </p>
          <p className="mt-2">
            We do not use advertising cookies or advertising IDs. You can change your mind at any time.{' '}
            <CookieSettingsButton className="text-[var(--terracotta)] hover:underline" />
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">10. Security</h2>
          <p>
            We use appropriate technical and organisational measures to protect your data,
            including encryption in transit and at rest, access controls, and regular security
            reviews.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">11. Children</h2>
          <p>
            Join Jamii is not directed to children under 16, and we do not knowingly collect
            data from them. If you believe a child has provided us with personal data, please
            contact us.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">12. Changes to this policy</h2>
          <p>
            We may update this policy from time to time. We will notify members of significant
            changes and update the "last updated" date above.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">13. Contact</h2>
          <p>
            Questions about this policy? Email{' '}
            <a href="mailto:privacy@joinjamii.com" className="text-[var(--terracotta)] hover:underline">
              privacy@joinjamii.com
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  )
}
