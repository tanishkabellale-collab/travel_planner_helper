import type { Metadata } from "next";
import { JetBrains_Mono, Manrope } from "next/font/google";
import "@/app/globals.css";
import { StateProvider } from "@/components/state/StateContext";
import { readPersistedStateCookie } from "@/lib/state-server";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SAFAR GO — Your verified local travel companion",
  description:
    "Plan smarter. Travel safer. Explore locally across India — verified local experiences, connectivity, power, care, menus, visas, and travel help.",
  icons: {
    icon: "/images/safar-go-logo.png",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialState = await readPersistedStateCookie();

  return (
    <html
      lang="en"
      data-state={initialState ?? "india"}
      className={`${manrope.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-surface font-sans text-text-primary antialiased">
        <StateProvider initialState={initialState}>{children}</StateProvider>
      </body>
    </html>
  );
}
