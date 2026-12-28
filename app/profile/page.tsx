import type { Metadata } from 'next'
import { ProfileView } from '@/components/profile-view'

export const metadata: Metadata = {
  title: 'Profile & Regional Theme',
  description: 'Manage your native state, active destination state, and regional theme settings.',
}

export default function ProfilePage() {
  return <ProfileView />
}
