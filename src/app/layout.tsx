import type { Metadata } from "next";
import { JetBrains_Mono, Manrope } from "next/font/google";
import "@/app/globals.css";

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
    "Plan smarter. Travel safer. Explore locally. Discover Maharashtra forts, verified local experiences, connectivity, power, care, and menus.",
  icons: {
    icon: "/images/safar-go-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-state="maharashtra"
      className={`${manrope.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-surface font-sans text-text-primary antialiased">
        {children}
      </body>
    </html>
  );
}
