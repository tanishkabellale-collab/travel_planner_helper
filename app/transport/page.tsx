import type { Metadata } from 'next'
import { TransportPlanner } from '@/components/transport/transport-planner'

export const metadata: Metadata = {
  title: 'Local Transport & Navigation',
  description:
    'Accessibility-aware local transport routes, metro, ferry, rail and last-mile options in Kerala and Uttar Pradesh.',
}

export default function TransportPage() {
  return <TransportPlanner />
}
