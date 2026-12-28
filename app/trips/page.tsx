import type { Metadata } from 'next'
import { TripsView } from '@/components/trips-view'

export const metadata: Metadata = {
  title: 'My Trips',
  description: 'Group accessible Kerala places into simple trips saved on this device for the prototype.',
}

export default function TripsPage() {
  return <TripsView />
}
