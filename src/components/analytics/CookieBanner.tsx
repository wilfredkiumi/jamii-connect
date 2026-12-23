'use client';

import Link from 'next/link';
import { useAnalyticsConsent } from '@/hooks/use-analytics-consent';
import { saveConsent } from '@/lib/analytics';

/** Asks once whether we may count visits. Accept and Reject carry equal weight. */
export function CookieBanner() {
  if (useAnalyticsConsent() !== 'unanswered') return null;

  const button =
    'h-10 flex-1 rounded-full border border-[var(--clay)] bg-white px-5 text-sm font-medium text-[var(--clay)] hover:bg-[var(--clay-50)]';

  return (
    <section
      aria-label="Cookie choice"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-md rounded-2xl border border-[var(--clay-200)] bg-white p-4 shadow-lg md:left-6 md:right-auto md:bottom-6"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <p className="font-semibold text-[var(--clay)]">Can we count your visit?</p>
      <p className="mt-1 text-sm text-[var(--clay-600)]">
        We&rsquo;d like to use Google Analytics cookies to see which pages people find useful. No
        adverts.{' '}
        <Link href="/privacy#cookies" className="underline">
          More about cookies
        </Link>
      </p>
      <div className="mt-3 flex gap-3">
        <button type="button" className={button} onClick={() => saveConsent('denied')}>
          Reject
        </button>
        <button type="button" className={button} onClick={() => saveConsent('granted')}>
          Accept
        </button>
      </div>
    </section>
  );
}

/** Reopens the banner so an earlier answer can be changed. */
export function CookieSettingsButton({ className }: { className?: string }) {
  if (useAnalyticsConsent() === 'off') return null;
  return (
    <button type="button" className={className} onClick={() => saveConsent(null)}>
      Cookie settings
    </button>
  );
}
