"use client";

import { useEffect } from "react";

// Registers /sw.js in production builds only, so local development never
// serves stale bundles from the cache.
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Installability is a nice-to-have; never break the page over it.
    });
  }, []);
  return null;
}
