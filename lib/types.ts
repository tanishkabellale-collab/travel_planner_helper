export type AccessibilityStatus =
  | 'verified'
  | 'provider'
  | 'community'
  | 'not-verified'
  | 'unknown'
  | 'recheck'

/** Whether the facility exists. Separate from how far the report can be trusted. */
export type Availability = 'available' | 'not-available' | 'unknown'

export type CategoryId = 'attractions' | 'stays' | 'restaurants' | 'facilities' | 'transport'

export type AccessibilityGroupId = 'mobility' | 'vision' | 'hearing' | 'sensory' | 'general'

export type FilterKey =
  | 'step-free'
  | 'ramp'
  | 'lift'
  | 'parking'
  | 'toilet'
  | 'seating'
  | 'doorway'
  | 'braille'
  | 'audio'
  | 'tactile'
  | 'contrast'
  | 'visual-alerts'
  | 'sign-language'
  | 'hearing-loop'
  | 'quiet'
  | 'sensory-info'
  | 'clear-signage'

export interface AccessibilityAttribute {
  key: FilterKey
  label: string
  group: Exclude<AccessibilityGroupId, 'general'>
  status: AccessibilityStatus
  availability: Availability
  note: string
  source: string
  updated: string
}

export interface RouteStep {
  label: string
  detail: string
  status: AccessibilityStatus
}

export interface PlaceRoute {
  title: string
  summary: string
  status: AccessibilityStatus
  updated: string
  steps: RouteStep[]
}

export interface PlaceImage {
  src: string
  alt: string
}

export interface Place {
  slug: string
  name: string
  category: CategoryId
  area: string
  district: string
  coords: { lat: number; lng: number }
  images: PlaceImage[]
  tagline: string
  overview: string[]
  status: AccessibilityStatus
  updated: string
  address: string
  entryNote: string
  attributes: AccessibilityAttribute[]
  gaps: string[]
  route: PlaceRoute
}

export interface Category {
  id: CategoryId
  label: string
  blurb: string
  image: string
  imageAlt: string
}

export interface FilterOption {
  key: string
  label: string
  hint?: string
}

export interface FilterGroup {
  id: AccessibilityGroupId
  label: string
  options: FilterOption[]
}

export type SortId = 'relevant' | 'recent' | 'name'

export interface AssistantMatch {
  slug: string
  reason: string
  missing?: string[]
}

export interface AssistantReply {
  answer: string
  matches?: AssistantMatch[]
  missing?: string[]
  sources?: string[]
  alternatives?: AssistantMatch[]
  followUps?: string[]
  disclaimer: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text?: string
  reply?: AssistantReply
}

export interface Trip {
  id: string
  name: string
  when: string
  placeSlugs: string[]
  createdAt: number
}

export type ReportType = 'temporary' | 'update' | 'missing' | 'incorrect'

export interface ReportSubmission {
  id: string
  reference: string
  placeSlug: string
  type: ReportType
  area: string
  description: string
  visitDate: string | null
  photos: string[]
  contributorName: string
  createdAt: number
  status: 'pending'
}
