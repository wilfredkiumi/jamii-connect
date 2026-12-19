import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "You're offline · Join Jamii",
  robots: { index: false },
};

// Served by the service worker when a page can't load because the device has
// no connection. Kept static so it can be cached at install time.
export default function OfflinePage() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      {/* Plain img: the service worker caches this exact URL for offline use. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={72} height={72} className="mb-6 rounded-2xl" />
      <h1 className="font-display text-2xl font-semibold text-[var(--clay)]">You&apos;re offline</h1>
      <p className="mt-3 text-[var(--clay-600)]">
        We can&apos;t reach Join Jamii right now. Check your connection and try again. Your people will still be here.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex h-11 items-center rounded-full bg-[var(--clay)] px-6 text-sm font-medium text-white"
      >
        Try again
      </Link>
    </section>
  );
}
