import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ReportView } from '@/components/report-view'

export const metadata: Metadata = {
  title: 'Report Accessibility Information',
  description:
    'Report a temporary accessibility problem, update an existing detail or flag missing information. Every submission is marked Pending review.',
}

function ReportFallback() {
  return (
    <div className="container-page py-10">
      <div className="h-14 w-80 animate-pulse rounded-full bg-leaf" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_330px]">
        <div className="h-[640px] animate-pulse rounded-3xl bg-leaf" />
        <div className="h-[360px] animate-pulse rounded-3xl bg-leaf" />
      </div>
      <span className="sr-only">Loading the report form…</span>
    </div>
  )
}

export default function ReportPage() {
  return (
    <Suspense fallback={<ReportFallback />}>
      <ReportView />
    </Suspense>
  )
}
