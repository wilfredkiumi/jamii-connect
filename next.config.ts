import type { NextConfig } from "next";

// Member photos are the only remote images Next may resize. Images on other
// sites use RemoteImage instead.
const photosCdn = process.env.PHOTOS_CDN_URL;

const nextConfig: NextConfig = {
  // Type and lint errors are no longer suppressed: they caught the
  // camelCase/snake_case drift between the UI and the database schema.
  images: {
    remotePatterns: photosCdn ? [new URL(`${photosCdn.replace(/\/$/, "")}/avatars/**`)] : [],
  },
};

export default nextConfig;
