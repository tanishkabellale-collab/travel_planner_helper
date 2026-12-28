export type RegionId = 'kerala' | 'uttar-pradesh'

export type NativeStateOption = RegionId | 'other'

export type ThemePreference = 'auto' | RegionId

export type DataOrigin = 'demo' | 'real' | 'estimate'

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
  regionId?: RegionId
  dataOrigin?: DataOrigin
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

export interface EditableItineraryItem {
  placeSlug: string
  placeName: string
  note: string
  accessibilityHint: string
  transportHint: string
  crowdHint: string
}

export interface EditableItinerary {
  title: string
  regionId: RegionId
  when: string
  items: EditableItineraryItem[]
  sources: string[]
}

export interface AssistantReply {
  answer: string
  matches?: AssistantMatch[]
  missing?: string[]
  sources?: string[]
  alternatives?: AssistantMatch[]
  followUps?: string[]
  itinerary?: EditableItinerary
  providerMode?: 'gemini' | 'grounded-fallback'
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

export type ModerationStatus = 'pending' | 'approved' | 'rejected' | 'needs_clarification'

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
  status: ModerationStatus
  moderationNotes?: string
}

// --- Feature 11: Review Trust ---
export type ReviewSignalType =
  | 'burst_activity'
  | 'duplicate_text'
  | 'rating_anomaly'
  | 'missing_evidence'
  | 'repetitive_activity'

export type SignalSeverity = 'low' | 'medium' | 'high'

export interface ReviewTrustSignal {
  signalType: ReviewSignalType
  severity: SignalSeverity
  reason: string
}

export interface PlaceReview {
  id: string
  placeSlug: string
  authorName: string
  rating: number
  title: string
  body: string
  visitDate: string | null
  hasEvidence: boolean
  visitVerified: boolean
  moderationStatus: ModerationStatus
  moderationNotes?: string
  signals: ReviewTrustSignal[]
  createdAt: string
  updatedAt: string
}

// --- Feature 13: Crowd Intelligence ---
export type CrowdLevel = 'low' | 'moderate' | 'high' | 'very_high' | 'unknown'

export type CrowdDataType =
  | 'live_observation'
  | 'historical_pattern'
  | 'forecast'
  | 'community_report'
  | 'demo_data'

export interface CrowdObservation {
  id: string
  placeSlug: string
  crowdLevel: Exclude<CrowdLevel, 'unknown'>
  observedAt: string
  note: string
  moderationStatus: ModerationStatus
  moderationNotes?: string
  createdAt: string
}

export interface QuieterAlternative {
  slug: string
  name: string
  area: string
  crowdLevel: CrowdLevel
  dataType: CrowdDataType
  reason: string
}

export interface CrowdSummary {
  placeSlug: string
  currentLevel: CrowdLevel
  dataType: CrowdDataType
  estimatedWaitMinutes: number | null
  busyPeriods: string[]
  quietPeriods: string[]
  forecastNotes: string
  sourceLabel: string
  sampleCount: number
  lastUpdated: string | null
  isStale: boolean
  alternatives: QuieterAlternative[]
}

// --- Feature 19: Local Transport & Navigation ---
export type TransportMode =
  | 'bus'
  | 'metro'
  | 'train'
  | 'ferry'
  | 'auto_rickshaw'
  | 'taxi'
  | 'airport_transfer'
  | 'walking'

export type TransportInfoType =
  | 'live_info'
  | 'published_schedule'
  | 'estimated_info'
  | 'community_info'
  | 'demo_data'

export type RouteAccessibilityStatus =
  | 'accessible'
  | 'partial'
  | 'not_accessible'
  | 'unknown'

export interface TransportStop {
  id: string
  name: string
  area: string
  city: string
  lat: number
  lng: number
  accessibilityStatus: RouteAccessibilityStatus
  stepFree: boolean | null
  liftAvailable: boolean | null
  rampAvailable: boolean | null
  accessibilityNotes: string
}

export interface TransportSegment {
  order: number
  from: TransportStop
  to: TransportStop
  mode: TransportMode
  durationMinutes: number | null
  walkingMeters: number | null
  accessibilityStatus: RouteAccessibilityStatus
  notes: string
}

export interface TransportOption {
  id: string
  regionId: RegionId
  code: string
  name: string
  operatorName: string
  mode: TransportMode
  infoType: TransportInfoType
  origin: TransportStop
  destination: TransportStop
  destinationPlaceSlug?: string
  fareNote: string | null
  durationMinutes: number | null
  scheduleNote: string | null
  paymentMethod: string | null
  accessibilityStatus: RouteAccessibilityStatus
  accessibilityLimitations: string
  officialSource: string
  lastUpdated: string
  segments: TransportSegment[]
}

// --- Feature 18: Solo Traveller Support & Companion Safety ---
export type AgeGroup = 'unknown' | 'minor' | 'adult'

export type AgeAssuranceStatus = 'unverified' | 'self_declared' | 'moderator_verified'

export interface TravelPreferences {
  preferredRegion: RegionId | null
  activities: string[]
  interests: string[]
  groupActivityTypes: string[]
  generalDates: string
  preferredLanguage: string
  groupSizePref: 'solo' | 'small_2_4' | 'group_5_plus'
  accessibilityNotes: string
  discoverable: boolean
}

export interface CompanionCandidate {
  userId: string
  displayName: string
  preferredRegion: RegionId | null
  activities: string[]
  interests: string[]
  generalDates: string
  preferredLanguage: string
  groupSizePref: string
}

export interface TravelGroup {
  id: string
  regionId: RegionId
  title: string
  generalDates: string
  description: string
  isFamilySafe: boolean
  membersCount: number
  createdAt: string
}

export interface SafetyReport {
  id: string
  targetType: 'user' | 'group' | 'content'
  targetId: string
  reason: string
  details: string
  moderationStatus: ModerationStatus
  moderationNotes?: string
  createdAt: string
}

// --- Local User Profile ---
export interface LocalProfile {
  displayName: string
  email: string
  nativeState: NativeStateOption
  activeDestinationState: RegionId
  preferredTheme: ThemePreference
  autoSwitchDestinationTheme: boolean
  ageGroup: AgeGroup
  ageAssuranceStatus: AgeAssuranceStatus
  companionOptIn: boolean
  createdAt: string
}
