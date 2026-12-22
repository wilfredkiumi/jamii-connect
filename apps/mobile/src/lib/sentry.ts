import * as Sentry from '@sentry/react-native';

import { SENTRY_DSN } from '@/lib/config';

const withoutQuery = (text: string) => text.replace(/[?#]\S*/g, '');

function stripQueries(data?: Record<string, unknown>) {
  for (const [key, value] of Object.entries(data ?? {})) {
    if (typeof value === 'string') data![key] = withoutQuery(value);
  }
}

/** Errors, crashes and sampled performance data, with no personal data. Off while the DSN is blank. */
export function initSentry() {
  Sentry.init({
    dsn: SENTRY_DSN,
    enabled: Boolean(SENTRY_DSN) && !__DEV__,
    sendDefaultPii: false,
    tracesSampleRate: 0.1,
    // Don't add tracing headers to our API calls.
    tracePropagationTargets: [],
    // Search text and other member input travels in query strings, and console
    // output can hold anything, so neither leaves the phone.
    beforeBreadcrumb: (breadcrumb) => {
      if (breadcrumb.category === 'console') return null;
      stripQueries(breadcrumb.data);
      return breadcrumb;
    },
    beforeSendSpan: (span) => {
      if (span.description) span.description = withoutQuery(span.description);
      stripQueries(span.data);
      return span;
    },
  });
}
