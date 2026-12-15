export const metadata = {
  title: 'Privacy Policy — Jamii Connect',
  description: 'How Jamii Connect collects, uses, and protects your personal information.',
}

const lastUpdated = '15 December 2025'

export default function PrivacyPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl prose prose-clay">
      <h1 className="text-display text-3xl font-bold text-[var(--clay)] mb-2">Privacy Policy</h1>
      <p className="text-sm text-[var(--clay-500)] mb-8">Last updated: {lastUpdated}</p>

      <div className="space-y-6 text-[var(--clay-700)]">
        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">1. Who we are</h2>
          <p>
            Jamii Connect ("we", "us", "our") operates the
            Jamii Connect platform at jamii-connect.app, a community platform for the African
            and Caribbean diaspora. This policy explains how we collect, use, and protect your
            personal information.
          </p>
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
              profile — heritage, location, profession, bio, avatar, languages, interests, and
              contact links.
            </li>
            <li>
              <strong>Content you post:</strong> posts, comments, event listings, job listings,
              services, and forum contributions.
            </li>
            <li>
              <strong>Usage data:</strong> pages visited, interactions, and device/browser
              information collected through cookies and similar technologies.
            </li>
            <li>
              <strong>Payment data:</strong> when you make a purchase (event tickets, featured
              listings), payment processing is handled by Stripe. We do not store full card
              numbers on our servers.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">3. How we use your information</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>To provide and maintain the platform and your profile.</li>
            <li>To show you relevant content, events, jobs, and services.</li>
            <li>To enable connections and messaging between members.</li>
            <li>To process payments and prevent fraud.</li>
            <li>To send service notifications and, with your consent, marketing communications.</li>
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
            AWS (hosting and authentication), Stripe (payments), Neon (database hosting), and
            Vercel (web hosting). These providers process data on our behalf and under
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
            To exercise these rights, email{' '}
            <a href="mailto:privacy@jamii-connect.app" className="text-[var(--terracotta)] hover:underline">
              privacy@jamii-connect.app
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">8. Data retention</h2>
          <p>
            We keep your data for as long as your account is active or as needed to provide our
            services. You may delete your account at any time, after which we will remove your
            personal data within 30 days, except where we are required to retain it for legal
            reasons.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[var(--clay)] mb-2">9. Cookies</h2>
          <p>
            We use essential cookies for authentication and session management, and analytics
            cookies to understand how the platform is used. You can control cookies through
            your browser settings.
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
            Jamii Connect is not directed to children under 16, and we do not knowingly collect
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
            <a href="mailto:privacy@jamii-connect.app" className="text-[var(--terracotta)] hover:underline">
              privacy@jamii-connect.app
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  )
}
