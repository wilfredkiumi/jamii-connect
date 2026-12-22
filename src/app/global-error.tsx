"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import "./globals.css";

// Shown when the root layout itself fails, so it brings its own <html>.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-background antialiased">
        <section className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 py-16 text-center">
          <h1 className="font-display text-2xl font-semibold text-[var(--clay)]">Something went wrong</h1>
          <p className="mt-3 text-[var(--clay-600)]">
            Sorry, this page didn&apos;t load. We&apos;ve been told about it. Please try again.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-8 inline-flex h-11 items-center rounded-full bg-[var(--clay)] px-6 text-sm font-medium text-white"
          >
            Try again
          </button>
        </section>
      </body>
    </html>
  );
}
