"use client";

import { useEffect, useState } from "react";
import { Ellipsis, Menu, Share, SquarePlus, X } from "lucide-react";
import { useAnalyticsConsent } from "@/hooks/use-analytics-consent";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISSED_KEY = "jamii-install-dismissed-at";
const SNOOZE_DAYS = 14;

function recentlyDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISSED_KEY));
    return at > 0 && Date.now() - at < SNOOZE_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari exposes this instead of the display-mode media query.
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari() {
  const ua = navigator.userAgent;
  const iOS = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  // Chrome, Firefox and Edge on iOS can add to home screen too, but the share
  // sheet steps below are written for Safari. Since iOS 26, compact Safari
  // hides Share behind the menu button beside the address, so the copy
  // names that button first.
  return iOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

// A small, dismissible banner on phones. Android and desktop Chrome get a
// one-tap Install button; iOS Safari, which has no install API, gets the two
// Add to Home Screen steps.
export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIos, setShowIos] = useState(false);
  const [hidden, setHidden] = useState(true);
  const consent = useAnalyticsConsent();

  useEffect(() => {
    if (isStandalone() || recentlyDismissed()) return;

    if (isIosSafari()) {
      setShowIos(true);
      setHidden(false);
      return;
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setHidden(false);
    };
    const onInstalled = () => setHidden(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // The cookie banner sits in the same spot; wait until it has been answered.
  if (hidden || consent === "unanswered") return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {
      // Private browsing can block storage; hiding for this visit is enough.
    }
    setHidden(true);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
    setHidden(true);
  };

  return (
    <div
      role="dialog"
      aria-label="Install Join Jamii"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-2xl border border-[var(--clay-200)] bg-white p-4 shadow-lg md:hidden"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={44} height={44} className="rounded-xl" />
        <div className="flex-1 text-sm">
          <p className="font-semibold text-[var(--clay)]">Get the Join Jamii app</p>
          {showIos ? (
            <p className="mt-1 text-[var(--clay-600)]">
              Tap <Menu className="inline h-4 w-4 align-text-bottom" aria-label="Menu" /> (or{" "}
              <Ellipsis className="inline h-4 w-4 align-text-bottom" aria-label="More" />) by the address bar, then{" "}
              <span className="whitespace-nowrap">
                <Share className="inline h-4 w-4 align-text-bottom" aria-hidden /> Share
              </span>
              , then{" "}
              <span className="whitespace-nowrap">
                <SquarePlus className="inline h-4 w-4 align-text-bottom" aria-hidden /> Add to Home Screen
              </span>
              .
            </p>
          ) : (
            <p className="mt-1 text-[var(--clay-600)]">Add it to your home screen for one-tap access.</p>
          )}
        </div>
        <button type="button" onClick={dismiss} aria-label="Not now" className="-m-1 p-1 text-[var(--clay-500)]">
          <X className="h-5 w-5" />
        </button>
      </div>
      {!showIos && (
        <button
          type="button"
          onClick={install}
          className="mt-3 h-10 w-full rounded-full bg-[var(--clay)] text-sm font-medium text-white"
        >
          Install
        </button>
      )}
    </div>
  );
}
