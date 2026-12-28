import type { Metadata } from 'next'
import { ModeratorView } from '@/components/moderator-view'

export const metadata: Metadata = {
  title: 'Moderation Queue',
  description: 'Review flagged reviews, crowd reports, safety reports and accessibility submissions.',
}

export default function ModeratorPage() {
  return <ModeratorView />
}
