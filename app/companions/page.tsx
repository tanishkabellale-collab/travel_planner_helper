import type { Metadata } from 'next'
import { CompanionsView } from '@/components/companions/companions-view'

export const metadata: Metadata = {
  title: 'Solo Traveller Support & Safety',
  description:
    'Age-aware companion safety controls, private group trip planning, and safety reporting.',
}

export default function CompanionsPage() {
  return <CompanionsView />
}
