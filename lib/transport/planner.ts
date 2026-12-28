import type {
  RouteAccessibilityStatus,
  TransportInfoType,
  TransportMode,
  TransportOption,
} from '@/lib/types'

export const TRANSPORT_MODE_LABEL: Record<TransportMode, string> = {
  bus: 'Local Bus',
  metro: 'Metro',
  train: 'Train',
  ferry: 'Water Ferry',
  auto_rickshaw: 'Auto-rickshaw / E-rickshaw',
  taxi: 'Taxi / Cab',
  airport_transfer: 'Airport Transfer',
  walking: 'Walking',
}

export const TRANSPORT_INFO_TYPE_META: Record<
  TransportInfoType,
  { label: string; description: string }
> = {
  live_info: {
    label: 'Live information',
    description: 'Real-time departure or vehicle status from an active feed.',
  },
  published_schedule: {
    label: 'Published schedule',
    description: 'Timetable published by the operator — not a live departure guarantee.',
  },
  estimated_info: {
    label: 'Estimated information',
    description: 'Approximate duration or fare range based on typical conditions.',
  },
  community_info: {
    label: 'Community-submitted',
    description: 'Submitted by travellers and awaiting or completing moderation.',
  },
  demo_data: {
    label: 'Demo data',
    description: 'Sample transport record for prototype review — not live operational data.',
  },
}

export const ROUTE_ACCESS_META: Record<
  RouteAccessibilityStatus,
  { label: string; chip: string }
> = {
  accessible: {
    label: 'Accessible',
    chip: 'border-[#b9d8c4] bg-[#e4f1e7] text-[#1c5236]',
  },
  partial: {
    label: 'Partially accessible',
    chip: 'border-[#e7d3aa] bg-[#f9eed9] text-[#7d5a1c]',
  },
  not_accessible: {
    label: 'Not accessible',
    chip: 'border-[#ecc3af] bg-[#fbe9df] text-[#95401f]',
  },
  unknown: {
    label: 'Access unknown',
    chip: 'border-dashed border-[#d5cfc2] bg-[#f6f4ef] text-[#5e5a51]',
  },
}

export interface RoutePlanQuery {
  originQuery?: string
  destinationSlug?: string
  destinationQuery?: string
  mode?: TransportMode | 'all'
  wheelchairOnly?: boolean
}

export function planAccessibleRoutes(
  options: TransportOption[],
  query: RoutePlanQuery,
): TransportOption[] {
  const originNeedle = query.originQuery?.trim().toLowerCase() ?? ''
  const destNeedle = query.destinationQuery?.trim().toLowerCase() ?? ''

  return options.filter((opt) => {
    if (query.mode && query.mode !== 'all' && opt.mode !== query.mode) return false
    if (query.destinationSlug && opt.destinationPlaceSlug !== query.destinationSlug) return false
    if (query.wheelchairOnly && opt.accessibilityStatus !== 'accessible') return false
    if (originNeedle) {
      const hay = `${opt.origin.name} ${opt.origin.area} ${opt.origin.city} ${opt.name}`.toLowerCase()
      if (!hay.includes(originNeedle)) return false
    }
    if (destNeedle) {
      const hay = `${opt.destination.name} ${opt.destination.area} ${opt.destination.city} ${opt.name}`.toLowerCase()
      if (!hay.includes(destNeedle)) return false
    }
    return true
  })
}
