import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { DM_Sans, Fraunces } from 'next/font/google'
import './globals.css'
import { AppProvider } from '@/components/app-provider'
import { FeatureDataProvider } from '@/components/feature-data-provider'
import { RegionProvider } from '@/components/region-provider'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
})

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: {
    default: 'Travelerly — Accessible travel in Kerala & Uttar Pradesh',
    template: '%s · Travelerly',
  },
  description:
    'Explore Kerala and Uttar Pradesh with clear accessibility information, review trust signals, crowd intelligence, local transport and solo-traveller safety.',
  applicationName: 'Travelerly',
  keywords: [
    'Kerala accessible travel',
    'wheelchair accessible Kerala',
    'step-free travel India',
    'Travelerly',
    'accessibility travel guide',
  ],
  openGraph: {
    title: 'Travelerly — Explore · Plan · Travel',
    description:
      'Travel comfortably. Explore confidently. Accessibility information for Kerala, clearly labelled and easy to plan with.',
    type: 'website',
    locale: 'en_IN',
    images: ['/images/kerala/alappuzha-houseboat.jpg'],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light',
  themeColor: '#FFFEF8',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${dmSans.variable} ${fraunces.variable} bg-background`}>
      <body className="flex min-h-screen flex-col bg-background font-sans text-foreground antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-full focus:bg-forest focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-ivory"
        >
          Skip to main content
        </a>
        <AppProvider>
          <RegionProvider>
            <FeatureDataProvider>
              <SiteHeader />
              <main id="main" className="flex-1">
                {children}
              </main>
              <SiteFooter />
            </FeatureDataProvider>
          </RegionProvider>
        </AppProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
