import type { Breadcrumb, BrowserOptions, ExhaustiveDataCollection } from "@sentry/nextjs";

type Span = Parameters<NonNullable<BrowserOptions["beforeSendSpan"]>>[0];

// Errors and traces only, with no personal data. The SDK collects all of these
// by default, so each one is switched off here. `satisfies` makes the build
// fail if a new SDK version adds a category, so nothing turns on unnoticed.
const dataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: false, response: false },
  httpBodies: [],
  // Links carry emails, invite codes and unsubscribe tokens.
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  // Lines of our own source code around each error, not member data.
  frameContextLines: 5,
} satisfies ExhaustiveDataCollection;

const withoutQuery = (text: string) => text.replace(/[?#]\S*/g, "");

/**
 * Next.js records raw URLs on its own performance spans, which
 * `urlQueryParams: false` doesn't cover. Cut every query string before sending.
 */
export function stripSpanQueries(span: Span): Span {
  span.name = withoutQuery(span.name);
  for (const [key, value] of Object.entries(span.attributes)) {
    if (typeof value === "string") span.attributes[key] = withoutQuery(value);
  }
  return span;
}

/** Drops console output from the trail attached to each error: some log lines hold member IDs. */
export function dropConsoleBreadcrumbs(breadcrumb: Breadcrumb): Breadcrumb | null {
  return breadcrumb.category === "console" ? null : breadcrumb;
}

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

/** Shared by the browser, server and edge Sentry.init calls. */
export const sentryOptions = {
  dsn,
  // Nothing is sent until NEXT_PUBLIC_SENTRY_DSN is set.
  enabled: Boolean(dsn),
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
  dataCollection,
  beforeBreadcrumb: dropConsoleBreadcrumbs,
  beforeSendSpan: stripSpanQueries,
};
