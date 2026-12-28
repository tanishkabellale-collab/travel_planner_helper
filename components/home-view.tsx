'use client'

import { KeralaHome } from '@/components/home/kerala-home'
import { UttarPradeshHome } from '@/components/home/uttar-pradesh-home'
import { useRegion } from '@/components/region-provider'

export function HomeView() {
  const { effectiveThemeRegion } = useRegion()
  return effectiveThemeRegion === 'uttar-pradesh' ? <UttarPradeshHome /> : <KeralaHome />
}
