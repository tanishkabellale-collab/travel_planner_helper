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
  title: "Safar Go — Your trusted local guide, exactly when you need it.",
  description:
    "Safar Go helps travelers find reliable connectivity, essential utilities, care, menus, and local insights.",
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
    <html lang="en" className={`${manrope.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-surface font-sans text-text-primary antialiased">
        {children}
      </body>
    </html>
  );
}
