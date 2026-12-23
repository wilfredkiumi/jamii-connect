import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { AmplifyProvider } from "@/components/providers/amplify-provider";
import { Header } from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { CookieBanner } from "@/components/analytics/CookieBanner";

// Self-hosted variable fonts (SIL OFL, see src/app/fonts) so builds do not
// depend on reaching Google Fonts.
const dmSans = localFont({
  src: "./fonts/dm-sans-latin-wght-normal.woff2",
  variable: "--font-body",
  weight: "100 1000",
  display: "swap",
});

const outfit = localFont({
  src: "./fonts/outfit-latin-wght-normal.woff2",
  variable: "--font-display",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  // Absolute base for canonical and Open Graph URLs set by individual pages.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://joinjamii.com"),
  title: "Join Jamii — Family, away from home",
  description: "Find your people, wherever you are. Join Jamii connects African and Caribbean families across the diaspora. Jobs, events, services, and real connections from the continent to your city.",
  applicationName: "Join Jamii",
  // iOS reads these when a member adds the site to their home screen. The
  // touch icon itself comes from src/app/apple-icon.png.
  appleWebApp: {
    capable: true,
    title: "Jamii",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  // Next only emits the newer mobile-web-app-capable tag; iOS before 17.4
  // still needs the Apple one to open the home-screen app full screen.
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${dmSans.variable} ${outfit.variable} antialiased min-h-screen bg-background`}>
        <AmplifyProvider>
          <Header />
          <main className="flex-1">
            {children}
          </main>
          <Footer />
        </AmplifyProvider>
        <Toaster />
        <InstallPrompt />
        <CookieBanner />
        <GoogleAnalytics />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
