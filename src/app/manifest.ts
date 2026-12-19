import type { MetadataRoute } from "next";

// Web app manifest, served at /manifest.webmanifest. It lets Android and
// desktop browsers install Join Jamii as an app with its own icon and window.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Join Jamii",
    short_name: "Jamii",
    description:
      "Family, away from home. Find your people, wherever you are. Connecting African & Caribbean families across the diaspora.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#1C1917",
    theme_color: "#FFFFFF",
    categories: ["social", "lifestyle"],
    lang: "en-GB",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Events", url: "/events?source=pwa", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Jobs", url: "/jobs?source=pwa", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Services", url: "/services?source=pwa", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
