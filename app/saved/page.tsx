import type { Metadata } from 'next'
import { SavedView } from '@/components/saved-view'

export const metadata: Metadata = {
  title: 'Saved Places',
  description: 'Your shortlist of saved accessible places in Kerala, kept on this device for the prototype.',
}

export default function SavedPage() {
  return <SavedView />
}
