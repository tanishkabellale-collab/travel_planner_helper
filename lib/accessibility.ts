import type {
  AccessibilityAttribute,
  AccessibilityGroupId,
  AccessibilityStatus,
  Availability,
  Category,
  CategoryId,
  FilterGroup,
  FilterKey,
  Place,
  SortId,
} from './types'

export const DEMO_NOTICE =
  'Demonstration data: every accessibility detail in this prototype is a sample record created for design review. None of it is a verified real-world claim.'

export const DEMO_SHORT = 'Demo record · sample accessibility data'

export const STATUS_META: Record<
  AccessibilityStatus,
  { label: string; description: string; chip: string; dot: string }
> = {
  verified: {
    label: 'Verified',
    description:
      'In a live release, checked against evidence on file. In this demo nothing has been checked: the record is sample data.',
    chip: 'border-[#b9d8c4] bg-[#e4f1e7] text-[#1c5236]',
    dot: 'bg-[#2f7a52]',
  },
  provider: {
    label: 'Provider Reported',
    description:
      'Shared by the venue or operator. Useful context, but not independently checked.',
    chip: 'border-[#bdd2e6] bg-[#e8f0f8] text-[#2a537a]',
    dot: 'bg-[#3a6d9c]',
  },
  community: {
    label: 'Community Reported',
    description:
      'Reported by travellers. Helpful, but not independently checked.',
    chip: 'border-[#e7d3aa] bg-[#f9eed9] text-[#7d5a1c]',
    dot: 'bg-[#b98a35]',
  },
  'not-verified': {
    label: 'Not Verified',
    description: 'A detail was reported once and could not be confirmed on review.',
    chip: 'border-[#ddd3bf] bg-[#f4efe3] text-[#6a5a3f]',
    dot: 'bg-[#a08c68]',
  },
  unknown: {
    label: 'Unknown',
    description: 'No information has been recorded yet. Treat as an open question.',
    chip: 'border-dashed border-[#d5cfc2] bg-[#f6f4ef] text-[#5e5a51]',
    dot: 'bg-[#9b958a]',
  },
  recheck: {
    label: 'Needs Rechecking',
    description: 'The information is out of date or conflicting and is queued for a fresh check.',
    chip: 'border-[#ecc3af] bg-[#fbe9df] text-[#95401f]',
    dot: 'bg-[#c25a2f]',
  },
}

export const POSITIVE_STATUSES: AccessibilityStatus[] = ['verified', 'provider', 'community']

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  available: 'Available',
  'not-available': 'Not available',
  unknown: 'Unknown',
}

export const CATEGORIES: Category[] = [
  {
    id: 'attractions',
    label: 'Tourist Attractions',
    blurb: "Explore Kerala's gems",
    image: '/images/kerala/fort-kochi-fishing-nets.jpg',
    imageAlt: 'Chinese fishing nets silhouetted against the sunset in Fort Kochi',
  },
  {
    id: 'stays',
    label: 'Hotels and Stays',
    blurb: 'Find comfortable stays',
    image: '/images/kerala/kayal-heritage-homestay.jpg',
    imageAlt: 'A restored Kerala heritage homestay with a courtyard pool and terracotta roof',
  },
  {
    id: 'restaurants',
    label: 'Restaurants and Cafes',
    blurb: 'Taste the local flavour',
    image: '/images/kerala/kerala-sadya-restaurant.jpg',
    imageAlt: 'A traditional Kerala sadya served on a banana leaf',
  },
  {
    id: 'facilities',
    label: 'Public Facilities',
    blurb: 'Find essential services',
    image: '/images/kerala/tourism-info-centre.jpg',
    imageAlt: 'A heritage-style Kerala tourism information centre with a ramped forecourt',
  },
  {
    id: 'transport',
    label: 'Transport Facilities',
    blurb: 'Plan your journey',
    image: '/images/kerala/kerala-bus.jpg',
    imageAlt: 'A green Kerala passenger bus on a road lined with coconut palms',
  },
]

export const CATEGORY_LABEL: Record<CategoryId, string> = {
  attractions: 'Tourist Attraction',
  stays: 'Hotel or Stay',
  restaurants: 'Restaurant or Cafe',
  facilities: 'Public Facility',
  transport: 'Transport Facility',
}

export const FILTER_LABELS: Record<FilterKey, string> = {
  'step-free': 'Step-free entrance',
  ramp: 'Ramp available',
  lift: 'Lift or elevator',
  parking: 'Accessible parking',
  toilet: 'Accessible toilet',
  seating: 'Seating available',
  doorway: 'Wide doorways (90 cm+)',
  braille: 'Braille signage',
  audio: 'Audio assistance',
  tactile: 'Tactile paths',
  contrast: 'High-contrast signage',
  'visual-alerts': 'Visual alerts',
  'sign-language': 'Sign-language support',
  'hearing-loop': 'Hearing assistance',
  quiet: 'Quiet spaces',
  'sensory-info': 'Sensory information',
  'clear-signage': 'Clear, simple signage',
}

export const ATTRIBUTE_GROUP: Record<FilterKey, Exclude<AccessibilityGroupId, 'general'>> = {
  'step-free': 'mobility',
  ramp: 'mobility',
  lift: 'mobility',
  parking: 'mobility',
  toilet: 'mobility',
  seating: 'mobility',
  doorway: 'mobility',
  braille: 'vision',
  audio: 'vision',
  tactile: 'vision',
  contrast: 'vision',
  'visual-alerts': 'hearing',
  'sign-language': 'hearing',
  'hearing-loop': 'hearing',
  quiet: 'sensory',
  'sensory-info': 'sensory',
  'clear-signage': 'sensory',
}

export const GROUP_LABEL: Record<AccessibilityGroupId, string> = {
  mobility: 'Mobility',
  vision: 'Vision',
  hearing: 'Hearing',
  sensory: 'Sensory & cognitive',
  general: 'General',
}

export const GROUP_BLURB: Record<Exclude<AccessibilityGroupId, 'general'>, string> = {
  mobility: 'Entrances, level changes, parking and toilets',
  vision: 'Signage, tactile guidance and audio help',
  hearing: 'Alerts, interpreters and listening support',
  sensory: 'Calm spaces, predictability and simple wayfinding',
}

export const FILTER_GROUPS: FilterGroup[] = [
  {
    id: 'mobility',
    label: 'Mobility',
    options: [
      { key: 'step-free', label: 'Step-free entrance', hint: 'Level entry with no steps' },
      { key: 'ramp', label: 'Ramp available', hint: 'Ramped approach or threshold' },
      { key: 'lift', label: 'Lift or elevator', hint: 'Vertical access between floors' },
      { key: 'parking', label: 'Accessible parking', hint: 'Parking near a level entrance' },
      { key: 'toilet', label: 'Accessible toilet', hint: 'Grab rails and turning space' },
      { key: 'seating', label: 'Seating available', hint: 'Rest points along the visit' },
      { key: 'doorway', label: 'Wide doorways (90 cm+)', hint: 'Doorways at least 90 cm wide' },
    ],
  },
  {
    id: 'vision',
    label: 'Vision',
    options: [
      { key: 'braille', label: 'Braille signage', hint: 'Braille labels or panels' },
      { key: 'audio', label: 'Audio assistance', hint: 'Audio guides or staff reading aloud' },
      { key: 'tactile', label: 'Tactile paths', hint: 'Touch-detectable guidance' },
      { key: 'contrast', label: 'High-contrast signage', hint: 'Large, high-contrast wayfinding' },
    ],
  },
  {
    id: 'hearing',
    label: 'Hearing',
    options: [
      { key: 'visual-alerts', label: 'Visual alerts', hint: 'Visual alarms or notices' },
      { key: 'sign-language', label: 'Sign-language support', hint: 'Staff or guides who sign' },
      { key: 'hearing-loop', label: 'Hearing assistance', hint: 'Hearing loop or listening device' },
    ],
  },
  {
    id: 'sensory',
    label: 'Sensory & cognitive',
    options: [
      { key: 'quiet', label: 'Quiet spaces', hint: 'Low-stimulation places to pause' },
      { key: 'sensory-info', label: 'Sensory information', hint: 'Advance notes on noise, light and crowds' },
      { key: 'clear-signage', label: 'Clear, simple signage', hint: 'Plain-language directions' },
    ],
  },
  {
    id: 'general',
    label: 'General',
    options: [
      {
        key: 'recently-verified',
        label: 'Recently verified',
        hint: 'Has a verified detail updated in the last 12 months',
      },
      { key: 'photos', label: 'Photos available', hint: 'More than one photo on the record' },
      { key: 'community-reports', label: 'Community reports', hint: 'Includes at least one traveller report' },
    ],
  },
]

export const FILTER_LABEL_BY_KEY: Record<string, string> = Object.fromEntries(
  FILTER_GROUPS.flatMap((group) => group.options.map((option) => [option.key, option.label])),
)

export const SORT_OPTIONS: { id: SortId; label: string }[] = [
  { id: 'relevant', label: 'Most Relevant' },
  { id: 'recent', label: 'Recently Updated' },
  { id: 'name', label: 'Name (A–Z)' },
]

export const SUGGESTED_PROMPTS = [
  'Find step-free attractions in Kochi.',
  'Compare accessibility information for hotels.',
  'Find places with lift access.',
  'Suggest alternatives when information is missing.',
]

export function formatUpdated(iso: string): string {
  const date = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric' }).format(date)
}

export function formatUpdatedLong(iso: string): string {
  const date = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}

export function getAttribute(place: Place, key: string): AccessibilityAttribute | undefined {
  return place.attributes.find((attribute) => attribute.key === key)
}

export function attributeIsPositive(attribute?: AccessibilityAttribute): boolean {
  return Boolean(attribute && attribute.availability === 'available' && POSITIVE_STATUSES.includes(attribute.status))
}

export function placeHasPositive(place: Place, key: string): boolean {
  if (key === 'photos') return place.images.length > 1
  if (key === 'community-reports') {
    return (
      place.status === 'community' || place.attributes.some((attribute) => attribute.status === 'community')
    )
  }
  if (key === 'recently-verified') {
    const cutoff = new Date()
    cutoff.setFullYear(cutoff.getFullYear() - 1)
    const since = cutoff.toISOString().slice(0, 10)
    return place.attributes.some((attribute) => attribute.status === 'verified' && attribute.updated >= since)
  }
  return attributeIsPositive(getAttribute(place, key))
}

export function countPositive(place: Place): number {
  return place.attributes.filter(attributeIsPositive).length
}

export function groupAttributes(place: Place, group: Exclude<AccessibilityGroupId, 'general'>) {
  return place.attributes.filter((attribute) => attribute.group === group)
}

function searchHaystack(place: Place): string {
  return [
    place.name,
    place.area,
    place.district,
    place.tagline,
    CATEGORY_LABEL[place.category],
    CATEGORIES.find((category) => category.id === place.category)?.label ?? '',
    ...place.attributes
      .filter(attributeIsPositive)
      .map((attribute) => `${attribute.label} ${attribute.note}`),
  ]
    .join(' ')
    .toLowerCase()
}

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'at',
  'find',
  'for',
  'in',
  'is',
  'me',
  'near',
  'of',
  'or',
  'place',
  'places',
  'show',
  'the',
  'to',
  'with',
])

export function tokenize(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[.,!?;:()"']/g, ' ')
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token))
}

function scorePlace(place: Place, query: string): number {
  const tokens = tokenize(query)
  if (tokens.length === 0) return 1
  const haystack = searchHaystack(place)
  if (!tokens.every((token) => haystack.includes(token))) return 0
  let score = 1
  for (const token of tokens) {
    if (place.name.toLowerCase().includes(token)) score += 4
    else if (place.area.toLowerCase().includes(token)) score += 3
    else if (place.tagline.toLowerCase().includes(token)) score += 2
    else score += 1
  }
  return score
}

/** Every ticked need must be met. */
export function matchesFilters(place: Place, selected: string[]): boolean {
  return selected.every((key) => placeHasPositive(place, key))
}

export interface PlaceQuery {
  query?: string
  category?: CategoryId | 'all'
  filters?: string[]
  sort?: SortId
}

export function filterPlaces(places: Place[], { query = '', category = 'all', filters = [], sort = 'relevant' }: PlaceQuery) {
  const scored = places
    .filter((place) => (category === 'all' ? true : place.category === category))
    .map((place) => ({ place, score: scorePlace(place, query) }))
    .filter((entry) => entry.score > 0 && matchesFilters(entry.place, filters))

  const sorted = [...scored]
  if (sort === 'recent') {
    sorted.sort((a, b) => b.place.updated.localeCompare(a.place.updated))
  } else if (sort === 'name') {
    sorted.sort((a, b) => a.place.name.localeCompare(b.place.name))
  } else if (query.trim()) {
    sorted.sort((a, b) => b.score - a.score || b.place.updated.localeCompare(a.place.updated))
  }
  return sorted.map((entry) => entry.place)
}

export function filterCountInCategory(places: Place[], category: CategoryId | 'all', key: string): number {
  return places.filter(
    (place) => (category === 'all' ? true : place.category === category) && placeHasPositive(place, key),
  ).length
}

export function placesWithAttribute(places: Place[], key: string): Place[] {
  return places.filter((place) => placeHasPositive(place, key))
}

export function sourcesFor(place: Place): { source: string; latest: string; count: number }[] {
  const map = new Map<string, { source: string; latest: string; count: number }>()
  for (const attribute of place.attributes) {
    const existing = map.get(attribute.source)
    if (!existing) {
      map.set(attribute.source, { source: attribute.source, latest: attribute.updated, count: 1 })
    } else {
      existing.count += 1
      if (attribute.updated > existing.latest) existing.latest = attribute.updated
    }
  }
  return [...map.values()].sort((a, b) => b.latest.localeCompare(a.latest))
}

export function reportTypeLabel(type: string): string {
  switch (type) {
    case 'temporary':
      return 'Temporary problem'
    case 'update':
      return 'Update existing information'
    case 'missing':
      return 'Missing information'
    case 'incorrect':
      return 'Incorrect information'
    default:
      return 'Report'
  }
}
