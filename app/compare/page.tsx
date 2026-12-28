import type { Metadata } from 'next'
import { CompareView } from '@/components/compare-view'

export const metadata: Metadata = {
  title: 'Compare Places',
  description: 'Compare accessibility details for up to three Kerala places side by side, including missing information.',
}

export default function ComparePage() {
  return <CompareView />
}
