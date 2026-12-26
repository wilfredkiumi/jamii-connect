'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAnalyticsConsent } from '@/hooks/use-analytics-consent';
import { CONSENT_DAYS, GA_ID, clearAnalyticsCookies, isTrackedPath, reportableUrl } from '@/lib/analytics';

type GtagWindow = Window & { dataLayer?: unknown[]; [disableFlag: `ga-disable-${string}`]: boolean };

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._args: unknown[]) {
  const w = window as unknown as GtagWindow;
  w.dataLayer = w.dataLayer || [];
  // Google's tag only reads real `arguments` objects from the queue, not arrays.
  // eslint-disable-next-line prefer-rest-params
  w.dataLayer.push(arguments);
}

const DISABLE_FLAG = `ga-disable-${GA_ID}` as const;

let tag: Promise<void> | null = null;

/**
 * Loads Google's tag once. While it starts up it sends its own page view with the
 * raw address and title, even with `send_page_view: false`, so it must load while
 * the disable flag is on. Turn the flag off only once this resolves.
 */
function loadTag(page: Record<string, string>): Promise<void> {
  if (tag) return tag;
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  gtag('js', new Date());
  // Set before the config so nothing goes out with the raw address.
  gtag('set', page);
  gtag('config', GA_ID, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: CONSENT_DAYS * 24 * 60 * 60,
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  tag = new Promise((resolve) => {
    script.onload = () => setTimeout(resolve, 0);
  });
  document.head.appendChild(script);
  return tag;
}

/** Loads Google Analytics after consent and reports each page visited. */
export function GoogleAnalytics() {
  const consent = useAnalyticsConsent();
  const pathname = usePathname();
  const previousUrl = useRef<string | null>(null);

  useEffect(() => {
    if (consent === 'off') return;
    const w = window as unknown as GtagWindow;
    w[DISABLE_FLAG] = true;
    if (consent !== 'granted') {
      clearAnalyticsCookies();
      return;
    }
    if (!isTrackedPath(pathname)) return;

    const url = reportableUrl(window.location.href);
    const referrer =
      previousUrl.current ?? (document.referrer ? reportableUrl(document.referrer) : '');
    previousUrl.current = url;
    // The page is named by its path: titles lag behind client-side navigation
    // and profile titles contain the member's name. `set` makes the automatic
    // events (scrolls, downloads) use the same cleaned values.
    const page = { page_location: url, page_referrer: referrer, page_title: new URL(url).pathname };
    let current = true;
    loadTag(page).then(() => {
      // They may have moved on or changed their answer while the tag loaded.
      if (!current) return;
      w[DISABLE_FLAG] = false;
      gtag('set', page);
      gtag('event', 'page_view', page);
    });
    return () => {
      current = false;
    };
  }, [consent, pathname]);

  return null;
}
