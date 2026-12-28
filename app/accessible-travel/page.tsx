import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Explorer } from '@/components/explore/explorer'

export const metadata: Metadata = {
  title: 'Accessible Travel in Kerala',
  description:
    'Search and filter accessible places, stays, restaurants, facilities and transport in Kerala. Compare status labels, evidence notes and missing information before you plan.',
}

function ExplorerFallback() {
  return (
    <div>
      <div className="h-[420px] w-full animate-pulse bg-forest-deep" />
      <div className="container-page py-10">
        <div className="h-16 w-full max-w-3xl animate-pulse rounded-full bg-leaf" />
        <div className="mt-8 grid gap-4 lg:grid-cols-[268px_1fr]">
          <div className="h-[520px] animate-pulse rounded-3xl bg-leaf" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-[320px] animate-pulse rounded-3xl bg-leaf" />
            <div className="h-[320px] animate-pulse rounded-3xl bg-leaf" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading the accessible travel explorer…</span>
    </div>
  )
}

export default function AccessibleTravelPage() {
  return (
    <Suspense fallback={<ExplorerFallback />}>
      <Explorer />
    </Suspense>
  )
}
