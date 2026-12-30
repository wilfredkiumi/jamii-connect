import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

// Member photos are the only remote images Next may resize. Images on other
// sites use RemoteImage instead.
const photosCdn = process.env.PHOTOS_CDN_URL;

const nextConfig: NextConfig = {
  // Shared workspace packages ship TypeScript source.
  transpilePackages: ["@jamii/types", "@jamii/validation", "@jamii/api-client", "@jamii/brand"],
  // Type and lint errors are no longer suppressed: they caught the
  // camelCase/snake_case drift between the UI and the database schema.
  images: {
    remotePatterns: photosCdn ? [new URL(`${photosCdn.replace(/\/$/, "")}/avatars/**`)] : [],
  },
  async redirects() {
    return [
      { source: "/forums/life-in-uk/:path*", destination: "/forums/life-abroad/:path*", permanent: true },
      // Butchers have their own address now; the filter used to be a query.
      {
        source: "/services/african-shops/:city",
        has: [{ type: "query", key: "type", value: "butcher" }],
        destination: "/services/african-shops/:city/butchers",
        permanent: true,
      },
      { source: "/blog/navigating-uk-immigration", destination: "/blog/global-talent-visa-uk", permanent: true },
    ];
  },
  // The service worker must never be served from a cache, or members get
  // stuck on an old version of the app.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

// Source maps are uploaded only when SENTRY_AUTH_TOKEN is set at build time.
export default withSentryConfig(nextConfig, {
  org: "vumi-hw",
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // By default only page files get source maps, so errors in shared code stay minified.
  widenClientFileUpload: true,
  silent: !process.env.CI,
});
