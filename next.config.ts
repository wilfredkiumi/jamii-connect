import type { NextConfig } from "next";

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

export default nextConfig;
