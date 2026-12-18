import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { AmplifyProvider } from "@/components/providers/amplify-provider";
import { Header } from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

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
  title: "Join Jamii — Family, away from home",
  description: "Find your people, wherever you are. Join Jamii connects African and Caribbean families across the UK diaspora. Jobs, events, services, and real connections from the continent to your city.",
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
      </body>
    </html>
  );
}
