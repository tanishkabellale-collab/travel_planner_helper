'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import {
  ArrowUpRight,
  Briefcase,
  CircleAlert,
  FileText,
  Info,
  Lightbulb,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react'
import { useApp } from '@/components/app-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getPlaceBySlug as getPlace } from '@/lib/data/places'
import type { AssistantMatch, AssistantReply, EditableItinerary } from '@/lib/types'

function MatchRow({ match, tone = 'match' }: { match: AssistantMatch; tone?: 'match' | 'alternative' }) {
  const place = getPlace(match.slug)
  if (!place) return null
  return (
    <li
      className={
        tone === 'match'
          ? 'rounded-2xl border border-forest/15 bg-card/85 p-3'
          : 'rounded-2xl border border-gold/30 bg-gold-soft/30 p-3'
      }
    >
      <div className="flex items-start gap-3">
        <span className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-leaf">
          <Image
            src={place.images[0].src}
            alt=""
            fill
            sizes="44px"
            className="object-cover"
          />
        </span>
        <div className="min-w-0 flex-1">
          <Link
            href={`/places/${place.slug}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-forest-deep underline-offset-4 hover:underline"
          >
            {place.name}
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
          <p className="mt-0.5 text-xs leading-relaxed text-ink/80">{match.reason}</p>
          {tone === 'match' && match.missing && match.missing.length > 0 && (
            <p className="mt-1.5 text-xs leading-relaxed text-[#8a5a20]">
              <span className="font-semibold">Not recorded here:</span> {match.missing.join(' ')}
            </p>
          )}
        </div>
      </div>
    </li>
  )
}

export function AssistantReplyView({ reply }: { reply: AssistantReply }) {
  return (
    <div className="space-y-3.5">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-forest text-ivory">
          <Sparkles className="size-3.5" aria-hidden="true" />
        </span>
        <p className="text-sm leading-relaxed text-ink">{reply.answer}</p>
      </div>

      {reply.matches && reply.matches.length > 0 && (
        <section aria-label="Matching places">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-forest uppercase">
            <Target className="size-3.5" aria-hidden="true" /> Matching reasons
          </p>
          <ul className="space-y-2">
            {reply.matches.map((match) => (
              <MatchRow key={match.slug} match={match} />
            ))}
          </ul>
        </section>
      )}

      {reply.missing && reply.missing.length > 0 && (
        <section
          aria-label="Missing information"
          className="rounded-2xl border border-[#ecc3af] bg-[#fdf3ec] p-3"
        >
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-[#95401f] uppercase">
            <CircleAlert className="size-3.5" aria-hidden="true" /> Missing or unconfirmed
          </p>
          <ul className="space-y-1.5">
            {reply.missing.map((item) => (
              <li key={item} className="flex gap-2 text-xs leading-relaxed text-ink/85">
                <span aria-hidden="true" className="mt-1.5 size-1 shrink-0 rounded-full bg-[#c25a2f]" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      )}

      {reply.alternatives && reply.alternatives.length > 0 && (
        <section aria-label="Alternative suggestions">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-gold-deep uppercase">
            <Lightbulb className="size-3.5" aria-hidden="true" /> Alternative suggestions
          </p>
          <ul className="space-y-2">
            {reply.alternatives.map((match) => (
              <MatchRow key={`${match.slug}-alt`} match={match} tone="alternative" />
            ))}
          </ul>
        </section>
      )}

      {reply.itinerary && <EditableItineraryCard initial={reply.itinerary} />}

      {reply.sources && reply.sources.length > 0 && (
        <section aria-label="Sources" className="rounded-2xl border border-border/80 bg-background/70 p-3">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">
            <FileText className="size-3.5" aria-hidden="true" /> Sources in this prototype
          </p>
          <ul className="space-y-1">
            {reply.sources.map((source) => (
              <li key={source} className="text-xs leading-relaxed text-muted-foreground">
                {source}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
        {reply.disclaimer}
      </p>
    </div>
  )
}

function EditableItineraryCard({ initial }: { initial: EditableItinerary }) {
  const { createTrip, addPlaceToTrip, pushToast } = useApp()
  const [title, setTitle] = useState(initial.title)
  const [when, setWhen] = useState(initial.when)
  const [items, setItems] = useState(initial.items)
  const [savedTripId, setSavedTripId] = useState<string | null>(null)

  function handleSave() {
    if (!title.trim() || items.length === 0) return
    const tripId = createTrip(title.trim(), when.trim() || 'Flexible')
    for (const item of items) {
      addPlaceToTrip(tripId, item.placeSlug)
    }
    setSavedTripId(tripId)
    pushToast({
      tone: 'success',
      title: 'Itinerary saved to My Trips',
      description: `${items.length} stop(s) added to "${title.trim()}".`,
    })
  }

  return (
    <section
      aria-label="Editable itinerary draft"
      className="rounded-2xl border border-forest/25 bg-ivory-warm p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-forest uppercase">
          <Briefcase className="size-3.5" aria-hidden="true" /> Editable Itinerary Draft
        </p>
        <span className="text-xs text-muted-foreground">Review &amp; edit before saving</span>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Trip title"
          className="h-8 rounded-xl bg-white text-xs font-semibold"
        />
        <Input
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          aria-label="Trip dates"
          className="h-8 rounded-xl bg-white text-xs"
        />
      </div>

      <ul className="mt-3 space-y-2">
        {items.map((item, idx) => (
          <li
            key={`${item.placeSlug}-${idx}`}
            className="flex items-start justify-between gap-2 rounded-xl border border-border/70 bg-white p-2.5 text-xs"
          >
            <div>
              <p className="font-semibold text-ink">
                {idx + 1}. {item.placeName}
              </p>
              <p className="mt-0.5 text-muted-foreground">{item.accessibilityHint}</p>
              <p className="text-muted-foreground">{item.crowdHint}</p>
              <p className="text-muted-foreground">{item.transportHint}</p>
            </div>
            <button
              type="button"
              onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
              aria-label={`Remove ${item.placeName} from draft`}
              className="rounded-full p-1 text-muted-foreground hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {savedTripId ? (
          <Link
            href="/trips"
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest underline"
          >
            View in My Trips
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        ) : (
          <span className="text-xs text-muted-foreground">
            Does not book tickets or contact anyone automatically.
          </span>
        )}
        <Button
          type="button"
          size="sm"
          disabled={items.length === 0 || Boolean(savedTripId)}
          onClick={handleSave}
          className="h-8 rounded-full bg-forest text-xs text-ivory hover:bg-forest-dark"
        >
          {savedTripId ? 'Saved to My Trips' : 'Save to My Trips'}
        </Button>
      </div>
    </section>
  )
}
