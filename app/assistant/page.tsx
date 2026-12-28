import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AssistantPage } from '@/components/assistant/assistant-page'

export const metadata: Metadata = {
  title: 'AI Travel Assistant — demo',
  description:
    'Ask a mock accessibility assistant to find step-free places in Kerala, compare stays and see what information is missing. Demonstration responses only — no live AI service is connected.',
}

function AssistantFallback() {
  return (
    <div className="container-page py-10">
      <div className="h-14 w-72 animate-pulse rounded-full bg-leaf" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="h-[560px] animate-pulse rounded-3xl bg-leaf" />
        <div className="h-[360px] animate-pulse rounded-3xl bg-leaf" />
      </div>
      <span className="sr-only">Loading the assistant…</span>
    </div>
  )
}

export default function AssistantRoute() {
  return (
    <Suspense fallback={<AssistantFallback />}>
      <AssistantPage />
    </Suspense>
  )
}
