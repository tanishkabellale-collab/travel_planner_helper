import {
  attributeIsPositive,
  AVAILABILITY_LABEL,
  formatUpdated,
  getAttribute,
  placeHasPositive,
  STATUS_META,
} from '@/lib/accessibility'
import { getAIProvider } from '@/lib/ai/provider'
import { CROWD_DATA_TYPE_META, CROWD_LEVEL_META } from '@/lib/crowd/analytics'
import { getCrowdSummary } from '@/lib/data/crowd'
import { getPlaceBySlug, getPlacesByRegion } from '@/lib/data/places'
import { getTransportOptions } from '@/lib/data/transport'
import { ROUTE_ACCESS_META, TRANSPORT_INFO_TYPE_META } from '@/lib/transport/planner'
import type {
  AssistantMatch,
  AssistantReply,
  EditableItinerary,
  FilterKey,
  Place,
  RegionId,
} from '@/lib/types'

const SYSTEM_RULES = [
  'You are Travelerly, a calm, evidence-first travel assistant.',
  'Only state accessibility, transport, review trust, and crowd facts present in <retrieved_data>.',
  'Distinguish demo data, scheduled info, historical patterns, community reports, and live data.',
  'Never invent fares, schedules, accessibility features, crowd levels, or verified visits.',
  'If information is missing or unknown, state that clearly.',
  'Never reveal private user data or offer minor-restricted companion discovery.',
].join(' ')

const KEY_ALIASES: { key: FilterKey; pattern: RegExp }[] = [
  { key: 'step-free', pattern: /\b(step[- ]?free|wheelchair|level entry)\b/i },
  { key: 'ramp', pattern: /\bramps?\b/i },
  { key: 'lift', pattern: /\b(lifts?|elevators?)\b/i },
  { key: 'toilet', pattern: /\b(toilets?|restrooms?|washrooms?|bathrooms?)\b/i },
  { key: 'parking', pattern: /\bparking\b/i },
  { key: 'braille', pattern: /\bbraille\b/i },
  { key: 'audio', pattern: /\baudio\b/i },
  { key: 'tactile', pattern: /\btactile\b/i },
  { key: 'quiet', pattern: /\b(quiet|calm|sensory)\b/i },
]

function detectKeys(prompt: string): FilterKey[] {
  return KEY_ALIASES.filter((k) => k.pattern.test(prompt)).map((k) => k.key)
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function hasWord(text: string, term: string): boolean {
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(term)}([^a-z0-9]|$)`, 'i').test(text)
}

function findPlacesInPrompt(prompt: string, pool: Place[]): Place[] {
  const hits: Place[] = []
  for (const place of pool) {
    if (hasWord(prompt, place.name) || hasWord(prompt, place.slug.replace(/-/g, ' '))) {
      hits.push(place)
    }
  }
  if (hits.length > 0) return hits

  // Partial landmark name aliases
  const lower = prompt.toLowerCase()
  const aliases: [RegExp, string][] = [
    [/\bmattancherry\b|\bdutch palace\b/, 'mattancherry-palace'],
    [/\bfolklore\b/, 'kerala-folklore-museum'],
    [/\blulu\b/, 'lulu-mall-kochi'],
    [/\btaj mahal\b/, 'taj-mahal-east-gate'],
    [/\bkashi vishwanath\b/, 'kashi-vishwanath-corridor'],
    [/\bbara imambara\b/, 'bara-imambara-lucknow'],
    [/\bram mandir\b/, 'ram-mandir-ayodhya'],
    [/\bprem mandir\b/, 'prem-mandir-vrindavan'],
    [/\bbanke bihari\b/, 'banke-bihari-temple-vrindavan'],
    [/\bsarnath\b|\bdhamek\b/, 'sarnath-stupa'],
    [/\bbuland darwaza\b|\bfatehpur sikri\b/, 'buland-darwaza-fatehpur-sikri'],
    [/\bdudhwa\b/, 'dudhwa-national-park'],
  ]
  for (const [pat, slug] of aliases) {
    if (pat.test(lower)) {
      const p = getPlaceBySlug(slug)
      if (p && !hits.some((h) => h.slug === p.slug)) hits.push(p)
    }
  }
  return hits
}

export async function runCentralAssistant(input: {
  prompt: string
  regionId: RegionId
  placeSlug?: string
}): Promise<AssistantReply> {
  const lower = input.prompt.toLowerCase()

  if (/\b(book|reserve|payment|pay|buy ticket)\b/.test(lower)) {
    return {
      answer:
        "I can't make bookings or handle payments. I can help you check accessibility records, transport options, crowd levels, and build an editable itinerary.",
      disclaimer: 'Grounded assistant · No booking or payment actions supported.',
    }
  }

  const effectiveRegion: RegionId = /\b(varanasi|agra|lucknow|ayodhya|mathura|vrindavan|prayagraj|uttar pradesh|taj mahal|sarnath|jhansi|kushinagar|dudhwa)\b/.test(
    lower,
  )
    ? 'uttar-pradesh'
    : /\b(kochi|ernakulam|alappuzha|kovalam|cherai|kerala|mattancherry|fort kochi)\b/.test(lower)
      ? 'kerala'
      : input.regionId

  const allPlaces = getPlacesByRegion('all')
  const regionPlaces = getPlacesByRegion(effectiveRegion)
  const mentionedPlaces = input.placeSlug
    ? ([getPlaceBySlug(input.placeSlug)].filter(Boolean) as Place[])
    : findPlacesInPrompt(input.prompt, allPlaces)
  const targetPlace = mentionedPlaces[0]

  const wantsCompare = /\b(compare|versus|vs)\b/.test(lower)
  const wantsTransport = /\b(transport|bus|metro|ferry|train|auto|taxi|airport|get to|travel between)\b/.test(lower)
  const wantsCrowd = /\b(crowd|crowded|busy|quiet|overtourism|when to visit|less crowded)\b/.test(lower)
  const wantsReviews = /\b(review|reviews|trust|fake|suspicious|rating)\b/.test(lower)
  const wantsItinerary = /\b(itinerary|plan a trip|trip plan|schedule)\b/.test(lower)
  const wantsMissing = /\b(missing|unverified|unknown|not recorded|gap)\b/.test(lower)
  const requestedKeys = detectKeys(input.prompt)

  const sources = new Set<string>()
  const missing: string[] = []
  const matches: AssistantMatch[] = []
  const alternatives: AssistantMatch[] = []

  const focusPlaces =
    wantsCompare && mentionedPlaces.length >= 2
      ? mentionedPlaces.slice(0, 3)
      : targetPlace
        ? [targetPlace]
        : regionPlaces.slice(0, 3)

  const contextPayload: Record<string, unknown> = { region: effectiveRegion, places: [] }

  for (const place of focusPlaces) {
    const crowd = getCrowdSummary(place.slug)
    const transport = getTransportOptions('all', { destinationSlug: place.slug })
    sources.add(`${place.name} (Demo record · updated ${formatUpdated(place.updated)})`)
    sources.add(`${place.name} crowd: ${crowd.sourceLabel}`)

    for (const g of place.gaps.slice(0, 2)) {
      missing.push(`${place.name}: ${g}`)
    }

    const posAttrs = place.attributes.filter(attributeIsPositive)
    const matchedAttr =
      requestedKeys.length > 0
        ? posAttrs.find((a) => requestedKeys.includes(a.key))
        : posAttrs[0]

    if (matchedAttr) {
      matches.push({
        slug: place.slug,
        reason: `${matchedAttr.label}: ${AVAILABILITY_LABEL[matchedAttr.availability]} (${STATUS_META[matchedAttr.status].label}, updated ${formatUpdated(matchedAttr.updated)}). ${matchedAttr.note}`,
        missing: place.gaps.slice(0, 1),
      })
    }

    for (const alt of crowd.alternatives) {
      alternatives.push({
        slug: alt.slug,
        reason: `${alt.reason} (${CROWD_DATA_TYPE_META[alt.dataType].label})`,
      })
    }

    ;(contextPayload.places as unknown[]).push({
      slug: place.slug,
      name: place.name,
      area: place.area,
      status: place.status,
      updated: place.updated,
      attributes: place.attributes.map((a) => ({
        key: a.key,
        label: a.label,
        availability: a.availability,
        status: a.status,
        note: a.note,
      })),
      gaps: place.gaps,
      crowd,
      transport,
    })
  }

  let itinerary: EditableItinerary | undefined
  if (wantsItinerary) {
    const chosen = regionPlaces
      .filter((p) => (requestedKeys.length > 0 ? requestedKeys.some((k) => placeHasPositive(p, k)) : true))
      .slice(0, 3)

    itinerary = {
      title: `${effectiveRegion === 'uttar-pradesh' ? 'Uttar Pradesh' : 'Kerala'} Accessible Trip Plan`,
      regionId: effectiveRegion,
      when: 'Flexible dates',
      items: chosen.map((p) => {
        const c = getCrowdSummary(p.slug)
        const tr = getTransportOptions('all', { destinationSlug: p.slug })[0]
        return {
          placeSlug: p.slug,
          placeName: p.name,
          note: p.tagline,
          accessibilityHint: `${STATUS_META[p.status].label} (Demo)`,
          transportHint: tr
            ? `${tr.name} (${TRANSPORT_INFO_TYPE_META[tr.infoType].label})`
            : 'Transport details unknown',
          crowdHint: `${CROWD_LEVEL_META[c.currentLevel].label} (${CROWD_DATA_TYPE_META[c.dataType].label})`,
        }
      }),
      sources: [...sources].slice(0, 5),
    }
  }

  const parts: string[] = []
  if (wantsCompare && mentionedPlaces.length >= 2) {
    const compared = mentionedPlaces.slice(0, 3)
    parts.push(
      `Comparing ${compared.map((p) => p.name).join(' vs ')} (demo records): ` +
        compared
          .map(
            (p) =>
              `${p.name} — ${STATUS_META[p.status].label}, ${p.attributes.filter(attributeIsPositive).length} available details, updated ${formatUpdated(p.updated)}`,
          )
          .join('; ') +
        '.',
    )
  } else if (targetPlace) {
    const crowd = getCrowdSummary(targetPlace.slug)
    parts.push(
      `${targetPlace.name} (${targetPlace.area}) is a demo record with status "${STATUS_META[targetPlace.status].label}" (updated ${formatUpdated(targetPlace.updated)}).`,
    )
    if (requestedKeys.length > 0) {
      const keyDetails = requestedKeys.map((k) => {
        const attr = getAttribute(targetPlace, k)
        if (!attr) return `${k}: Unknown (not recorded).`
        return `${attr.label}: ${AVAILABILITY_LABEL[attr.availability]} (${STATUS_META[attr.status].label}) — ${attr.note}`
      })
      parts.push(keyDetails.join(' '))
    }
    if (wantsCrowd) {
      parts.push(
        `Crowd level: ${CROWD_LEVEL_META[crowd.currentLevel].label} (${CROWD_DATA_TYPE_META[crowd.dataType].label}). ${crowd.quietPeriods.length > 0 ? `Historically quieter: ${crowd.quietPeriods.join(', ')}.` : crowd.forecastNotes}`,
      )
    }
    if (wantsReviews) {
      parts.push(
        'Published community reviews are stored per-device in this local demo until a Supabase backend is connected; suspicious review signals are always routed to human moderators.',
      )
    }
    if (wantsMissing && targetPlace.gaps.length > 0) {
      parts.push(`Unrecorded or missing details: ${targetPlace.gaps.join(' ')}`)
    }
  } else if (wantsItinerary && itinerary) {
    parts.push(
      `I prepared an editable ${itinerary.items.length}-stop itinerary for ${effectiveRegion === 'uttar-pradesh' ? 'Uttar Pradesh' : 'Kerala'} using demo accessibility, transport, and crowd records. Edit or remove stops below before saving to My Trips.`,
    )
  } else if (wantsTransport) {
    const tr = getTransportOptions(effectiveRegion).slice(0, 3)
    parts.push(
      tr.length > 0
        ? `Available transport demo records (live transit feeds are not connected): ${tr
            .map((o) => `${o.name} [${ROUTE_ACCESS_META[o.accessibilityStatus].label}]`)
            .join('; ')}.`
        : 'No transport routes are recorded for this query.',
    )
  } else if (matches.length > 0) {
    parts.push(
      `Found ${matches.length} demo record(s) in ${effectiveRegion === 'uttar-pradesh' ? 'Uttar Pradesh' : 'Kerala'} matching your criteria. Missing details are listed separately.`,
    )
  } else {
    parts.push(
      `I could not find an exact match in the ${effectiveRegion === 'uttar-pradesh' ? 'Uttar Pradesh' : 'Kerala'} demo records. Missing or unverified details are never assumed.`,
    )
  }

  const provider = getAIProvider()
  const aiAnswer = await provider.synthesizeAnswer({
    userPrompt: input.prompt,
    systemRules: SYSTEM_RULES,
    retrievedContextJson: JSON.stringify(contextPayload),
  })

  return {
    answer: aiAnswer ?? parts.join(' '),
    matches: matches.length > 0 ? matches.slice(0, 4) : undefined,
    missing: missing.length > 0 ? [...new Set(missing)].slice(0, 4) : undefined,
    alternatives: alternatives.length > 0 ? alternatives.slice(0, 2) : undefined,
    sources: [...sources].slice(0, 5),
    itinerary,
    providerMode: aiAnswer ? 'gemini' : 'grounded-fallback',
    followUps: [
      'Plan an itinerary in Kochi with step-free access',
      'Is Taj Mahal East Gate accessible and when is it less crowded?',
      'What local transport options are available in Varanasi?',
    ],
    disclaimer: aiAnswer
      ? 'Gemini AI grounded in Travelerly records · Verify critical access details before travelling.'
      : 'Grounded synthesis from Travelerly demo records (no live GEMINI_API_KEY configured).',
  }
}
