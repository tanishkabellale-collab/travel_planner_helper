import {
  attributeIsPositive,
  AVAILABILITY_LABEL,
  CATEGORY_LABEL,
  FILTER_LABELS,
  formatUpdated,
  getAttribute,
  placeHasPositive,
  STATUS_META,
} from './accessibility'
import { PLACES, getPlace } from './places'
import type { AssistantMatch, AssistantReply, CategoryId, FilterKey, Place } from './types'

export const ASSISTANT_DISCLAIMER =
  'Mock demo assistant · Answers are built from the sample records in this prototype. No live AI service is connected.'

export const ASSISTANT_INTRO =
  'I can search the sample accessibility records, compare places and point out what is still missing. Every answer shows its reasons and sources — and clearly says when information is unrecorded.'

const PLACE_ALIASES: [RegExp, string][] = [
  [/\bfort kochi\b(?!\s+(boutique|stay))/, 'fort-kochi'],
  [/\bmattancherry\b|\bdutch palace\b/, 'mattancherry-palace'],
  [/\bfolklore\b/, 'kerala-folklore-museum'],
  [/\blulu\b/, 'lulu-mall-kochi'],
  [/\bkovalam\b/, 'kovalam-beach'],
  [/\bcherai\b/, 'cherai-beach'],
  [/\bboat jetty\b|\bferry terminal\b/, 'alappuzha-boat-jetty'],
  [/\bbackwaters?\b|\bhouseboats?\b/, 'alappuzha-backwaters'],
  [/\bkayal heritage\b|\bheritage homestay\b/, 'kayal-heritage-homestay'],
  [/\bharbour house\b/, 'harbour-house-boutique-stay'],
  [/\bsadya kitchen\b/, 'kayal-sadya-kitchen'],
  [/\bmural leaf\b/, 'mural-leaf-cafe'],
]

interface Topic {
  test: RegExp
  keys: FilterKey[]
  /** For a group such as "hearing", any one of the keys counts. */
  any?: boolean
}

const TOPICS: Topic[] = [
  { test: /\bwheelchairs?\b|\bstep[- ]?free\b|\blevel entry\b|\bno steps\b/, keys: ['step-free'] },
  { test: /\bramps?\b/, keys: ['ramp'] },
  { test: /\blifts?\b|\belevators?\b/, keys: ['lift'] },
  { test: /\bparking\b|\bcar park\b|\bdrop[- ]off\b/, keys: ['parking'] },
  { test: /\btoilets?\b|\brestrooms?\b|\bwashrooms?\b|\bbathrooms?\b/, keys: ['toilet'] },
  { test: /\bseating\b|\bseats?\b|\bbench(es)?\b|\bsit down\b/, keys: ['seating'] },
  { test: /\bdoorways?\b|\bdoor width\b/, keys: ['doorway'] },
  { test: /\bbraille\b/, keys: ['braille'] },
  { test: /\baudio\b/, keys: ['audio'] },
  { test: /\btactile\b/, keys: ['tactile'] },
  { test: /\bcontrast\b/, keys: ['contrast'] },
  { test: /\bvisual alerts?\b/, keys: ['visual-alerts'] },
  { test: /\bsign[- ]language\b/, keys: ['sign-language'] },
  { test: /\bhearing loops?\b/, keys: ['hearing-loop'] },
  { test: /\bdeaf\b|\bhearing\b(?! loops?)/, keys: ['sign-language', 'hearing-loop', 'visual-alerts'], any: true },
  { test: /\bvision\b|\bblind\b|\bpartially sighted\b/, keys: ['braille', 'tactile', 'contrast', 'audio'], any: true },
  { test: /\bquiet\b|\bcalm\b|\bsensory\b|\bnois[ey]\b|\bcrowd(s|ed)?\b|\banxious\b|\boverwhelm/, keys: ['quiet', 'sensory-info'], any: true },
]

const OUT_OF_SCOPE = /\b(uttar pradesh|taj mahal|agra|varanasi|lucknow|delhi|mumbai|goa|jaipur|rajasthan|bengaluru|bangalore|chennai|tamil nadu|karnataka)\b/

function reply(partial: Omit<AssistantReply, 'disclaimer'>): AssistantReply {
  return { ...partial, disclaimer: ASSISTANT_DISCLAIMER }
}

function detectPlaces(lower: string): Place[] {
  return PLACE_ALIASES.map(([pattern, slug]) => ({ at: lower.search(pattern), slug }))
    .filter((hit) => hit.at >= 0)
    .sort((a, b) => a.at - b.at)
    .map((hit) => getPlace(hit.slug)!)
}

function categoryOf(lower: string): CategoryId | null {
  if (/\b(restaurants?|cafes?|café|eat|food|dining|sadya|coffee)\b/.test(lower)) return 'restaurants'
  if (/\b(hotels?|stays?|accommodation|rooms?|homestays?|sleep)\b/.test(lower)) return 'stays'
  if (/\b(transport|ferry|ferries|bus|buses|terminal)\b/.test(lower)) return 'transport'
  if (/\b(attractions?|sights?|sightseeing|monuments?|museums?|beach(es)?)\b/.test(lower)) return 'attractions'
  return null
}

function poolFor(lower: string): Place[] {
  const category = categoryOf(lower)
  let pool = category ? PLACES.filter((place) => place.category === category) : PLACES
  if (/\bbeach(es)?\b/.test(lower)) pool = pool.filter((place) => place.slug.endsWith('-beach'))
  if (/\bkochi\b|\bernakulam\b/.test(lower)) pool = pool.filter((place) => place.district.startsWith('Ernakulam'))
  if (/\balappuzha\b/.test(lower)) pool = pool.filter((place) => place.district.startsWith('Alappuzha'))
  return pool
}

/** One sentence that always says whether the thing exists, or that we do not know. */
function factFor(place: Place, key: FilterKey): string {
  const attribute = getAttribute(place, key)
  if (!attribute) return `${FILTER_LABELS[key]}: Unknown. Nothing is recorded.`
  const availability =
    attribute.status === 'recheck' || attribute.status === 'not-verified'
      ? attribute.availability === 'not-available'
        ? 'Reported as not available'
        : 'Unknown (unconfirmed)'
      : AVAILABILITY_LABEL[attribute.availability]
  return `${attribute.label}: ${availability}. ${attribute.note} (${STATUS_META[attribute.status].label}, sample data, ${formatUpdated(attribute.updated)}).`
}

function sourcesOf(places: Place[], keys?: FilterKey[]): string[] {
  const lines = places.flatMap((place) =>
    place.attributes
      .filter((attribute) => (keys ? keys.includes(attribute.key) : attributeIsPositive(attribute)))
      .slice(0, 2)
      .map((attribute) => `${place.name} — ${attribute.source} (${formatUpdated(attribute.updated)})`),
  )
  return [...new Set(lines)].slice(0, 5)
}

function factsReply(places: Place[], keys: FilterKey[]): AssistantReply {
  return reply({
    answer: `Here is what the sample ${places.length === 1 ? 'record says' : 'records say'} for ${places.map((p) => p.name).join(' and ')}. Nothing here has been checked in the real world, so confirm before you travel.`,
    matches: places.map((place) => ({
      slug: place.slug,
      reason: keys.map((key) => factFor(place, key)).join(' '),
    })),
    missing: places.flatMap((place) =>
      keys
        .filter((key) => (getAttribute(place, key)?.availability ?? 'unknown') === 'unknown')
        .map((key) => `${place.name} — ${FILTER_LABELS[key].toLowerCase()} is unknown.`),
    ),
    sources: sourcesOf(places, keys),
    followUps: [`What is missing from the ${places[0].name} record?`],
  })
}

function detailReply(place: Place): AssistantReply {
  const known = place.attributes.filter(attributeIsPositive)
  return reply({
    answer: `${place.name} is a ${CATEGORY_LABEL[place.category].toLowerCase()} with a sample record marked ${STATUS_META[place.status].label} (updated ${formatUpdated(place.updated)}). ${known.length} of ${place.attributes.length} listed details are recorded as available.`,
    matches: [{ slug: place.slug, reason: place.tagline, missing: place.gaps }],
    missing: place.gaps,
    sources: sourcesOf([place]),
  })
}

function compareReply(places: Place[]): AssistantReply {
  const keys: FilterKey[] = ['step-free', 'ramp', 'lift', 'toilet', 'parking']
  return reply({
    answer: `Comparing ${places.map((p) => p.name).join(' and ')} on the sample records. "Unknown" means nobody has recorded it; it does not mean the facility is missing.`,
    matches: places.map((place) => ({
      slug: place.slug,
      reason: keys.map((key) => `${FILTER_LABELS[key]}: ${AVAILABILITY_LABEL[getAttribute(place, key)?.availability ?? 'unknown']}.`).join(' '),
      missing: place.gaps.slice(0, 2),
    })),
    sources: sourcesOf(places, keys),
  })
}

function listReply(pool: Place[], topics: Topic[]): AssistantReply {
  const keys = [...new Set(topics.flatMap((topic) => topic.keys))]
  const wanted = topics.map((topic) => topic.keys.map((key) => FILTER_LABELS[key].toLowerCase()).join(' or ')).join(', and ')
  const found = pool.filter((place) =>
    topics.every((topic) => topic.keys.some((key) => placeHasPositive(place, key))),
  )
  const rest = pool.filter((place) => !found.includes(place))
  return reply({
    answer: found.length
      ? `${found.length} of ${pool.length} sample records list ${wanted} as available. These are demo records, so confirm before you travel.`
      : `No sample record in this search lists ${wanted} as available. That can mean unknown rather than absent.`,
    matches: found.slice(0, 5).map((place) => ({
      slug: place.slug,
      reason: keys.filter((key) => placeHasPositive(place, key)).map((key) => factFor(place, key)).join(' '),
    })),
    missing: rest.slice(0, 4).map((place) => {
      const absent = keys.every((key) => getAttribute(place, key)?.availability === 'not-available')
      return `${place.name} — ${absent ? 'reported as not available' : 'not confirmed'}.`
    }),
    sources: sourcesOf(found, keys),
  })
}

function absentReply(pool: Place[], keys: FilterKey[]): AssistantReply {
  const absent = pool.filter((place) => keys.some((key) => getAttribute(place, key)?.availability === 'not-available'))
  const unknown = pool.filter(
    (place) => !absent.includes(place) && !keys.some((key) => placeHasPositive(place, key)),
  )
  const label = FILTER_LABELS[keys[0]].toLowerCase()
  return reply({
    answer: `${absent.length} sample records report ${label} as not available. ${unknown.length} others have no confirmed information, which is not the same thing.`,
    matches: absent.map((place) => ({ slug: place.slug, reason: keys.map((key) => factFor(place, key)).join(' ') })),
    missing: unknown.map((place) => `${place.name} — ${label} is unknown.`),
    sources: sourcesOf(absent, keys),
  })
}

export function getAssistantReply(prompt: string, context?: { placeSlug?: string }): AssistantReply {
  const lower = prompt.toLowerCase().trim()
  const named = detectPlaces(lower)
  const contextPlace = context?.placeSlug ? getPlace(context.placeSlug) : undefined
  const places = named.length ? named : contextPlace ? [contextPlace] : []
  const topics = TOPICS.filter((topic) => topic.test.test(lower))
  const keys = [...new Set(topics.flatMap((topic) => topic.keys))]
  const examples = ['Find step-free attractions in Kochi.', 'Find places with lift access.']

  if (OUT_OF_SCOPE.test(lower)) {
    return reply({
      answer: `I can't answer that. This prototype only holds ${PLACES.length} sample records for places in Kerala.`,
      followUps: examples,
    })
  }
  if (/\b(book|booking|reserve|reservation|buy|pay)\b/.test(lower)) {
    return reply({
      answer: "I can't make bookings or payments. I can only show the sample accessibility records, so contact the venue or operator to book.",
      followUps: ['Compare accessibility information for hotels.'],
    })
  }
  if (/\b(fares?|prices?|cost|how much|timings?|timetable|schedule|departures?|opening hours)\b/.test(lower)) {
    const about = places.length ? places : /\b(ferry|ferries|boat)\b/.test(lower) ? [getPlace('alappuzha-boat-jetty')!] : []
    return reply({
      answer: 'Fares and timetables are not recorded in this prototype, so I do not know them. Please check with the operator or venue.',
      matches: about.map((place) => ({ slug: place.slug, reason: `Sample entry note, not a live schedule: ${place.entryNote}.` })),
    })
  }
  if (/\bcrowd(s|ed)?\b|\bbusy\b/.test(lower)) {
    const about = places.length ? places : poolFor(lower).filter((place) => getAttribute(place, 'quiet'))
    return reply({
      answer: 'I have no live or forecast crowd data. The notes below are sample community or provider comments about quieter times, not current conditions.',
      matches: about.slice(0, 4).map((place) => ({
        slug: place.slug,
        reason: `${factFor(place, 'quiet')}${getAttribute(place, 'sensory-info') ? ` ${factFor(place, 'sensory-info')}` : ''}`,
      })),
    })
  }
  if (/\b(compare|versus|vs)\b/.test(lower)) {
    if (named.length >= 2) return compareReply(named.slice(0, 3))
    const category = categoryOf(lower)
    if (named.length === 0 && category) return compareReply(PLACES.filter((p) => p.category === category).slice(0, 3))
    return reply({
      answer: named.length
        ? `Which place should I compare with ${named[0].name}?`
        : 'Which two places should I compare? You can also ask me to compare hotels or restaurants.',
      followUps: ['Compare Fort Kochi and Mattancherry Palace.', 'Compare accessibility information for hotels.'],
    })
  }

  const negated = /\b(no|without|lack(ing|s)?)\s+(a |an )?(lifts?|elevators?|ramps?|toilets?|parking)\b/.test(lower)
  if (negated && named.length === 0) return absentReply(poolFor(lower), keys)

  if (named.length) {
    if (/\b(missing|unknown|unrecorded)\b/.test(lower)) return detailReply(named[0])
    if (topics.length) {
      const wheelchair = /\bwheelchairs?\b|\baccessible\b/.test(lower) && !keys.includes('toilet')
      return factsReply(named, wheelchair ? [...new Set<FilterKey>([...keys, 'step-free', 'ramp', 'toilet', 'doorway'])] : keys)
    }
    if (/\baccessib(le|ility)\b/.test(lower)) return factsReply(named, ['step-free', 'ramp', 'lift', 'toilet'])
    return detailReply(named[0])
  }

  if (/\b(missing|alternatives?|instead|unknown|recheck|unrecorded)\b/.test(lower)) {
    const flagged = PLACES.filter((p) => ['recheck', 'unknown', 'not-verified'].includes(p.status))
    const alternatives: AssistantMatch[] = PLACES.filter((p) => !flagged.includes(p) && placeHasPositive(p, 'step-free'))
      .slice(0, 3)
      .map((place) => ({ slug: place.slug, reason: factFor(place, 'step-free') }))
    return reply({
      answer: 'These sample records have gaps or need a fresh check. The alternatives have a positive step-free entry, which you should still confirm.',
      matches: flagged.slice(0, 4).map((place) => ({
        slug: place.slug,
        reason: `${STATUS_META[place.status].label}. ${place.gaps[0]}`,
      })),
      alternatives,
      sources: sourcesOf(flagged),
    })
  }

  // A follow-up about the place currently being viewed.
  if (contextPlace && topics.length && !categoryOf(lower)) return factsReply([contextPlace], keys)
  if (topics.length) return listReply(poolFor(lower), topics)

  if (categoryOf(lower)) {
    const pool = poolFor(lower)
    return reply({
      answer: `${pool.length} sample ${pool.length === 1 ? 'record matches' : 'records match'}. Tell me which access needs matter and I can narrow them down.`,
      matches: pool.slice(0, 5).map((place) => ({
        slug: place.slug,
        reason: `${STATUS_META[place.status].label}. ${place.tagline}`,
      })),
      sources: sourcesOf(pool),
    })
  }

  if (contextPlace) return detailReply(contextPlace)

  return reply({
    answer: "I couldn't match that to the sample records, so I won't guess. Ask about a named place, or a need such as step-free entry, lifts, toilets, quiet spaces, vision or hearing support.",
    followUps: examples,
  })
}
