import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Mukta } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { TravelerlyThemeProvider } from "@/components/theme-provider";
import { getSessionUser } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/db/env";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const mukta = Mukta({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mukta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Travelerly — Verified Local Travel Help for India",
    template: "%s · Travelerly",
  },
  description:
    "Verified, source-backed local travel facts for India: where to stay, eat, pay, heal and move. Launching in Pune.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#6B1420",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, demoMode] = await Promise.all([
    getSessionUser(),
    Promise.resolve(isDemoMode()),
  ]);

  return (
    <html lang="en" className={`${cormorant.variable} ${mukta.variable}`}>
      <body className="min-h-screen bg-[var(--cream)] text-[var(--ink)] font-sans antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-[8px] focus:bg-[var(--gold)] focus:px-4 focus:py-2 focus:text-[var(--ink)] focus:font-semibold"
        >
          Skip to main content
        </a>
        <ServiceWorkerRegister />
        <TravelerlyThemeProvider>
          <AppShell user={user} isDemoMode={demoMode}>
            {children}
          </AppShell>
        </TravelerlyThemeProvider>
      </body>
    </html>
  );
}
