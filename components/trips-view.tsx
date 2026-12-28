'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  CalendarDays,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useApp } from '@/components/app-provider'
import { StatusBadge } from '@/components/status-badge'
import { formatUpdated } from '@/lib/accessibility'
import { ALL_PLACES as PLACES, getPlaceBySlug as getPlace } from '@/lib/data/places'
import { cn } from '@/lib/utils'

export function TripsView() {
  const {
    trips,
    hydrated,
    createTrip,
    deleteTrip,
    addPlaceToTrip,
    removePlaceFromTrip,
    updateTrip,
    movePlace,
    pushToast,
  } = useApp()
  const [selectedTripId, setSelectedTripId] = useState<string>('')
  const [name, setName] = useState('')
  const [when, setWhen] = useState('')
  const [nameError, setNameError] = useState('')
  const [addSlug, setAddSlug] = useState<string>('')
  const [editing, setEditing] = useState<{ id: string; name: string; when: string } | null>(null)

  const activeTrip = trips.find((trip) => trip.id === selectedTripId) ?? trips[0]
  const tripPlaces = activeTrip
    ? activeTrip.placeSlugs.map((slug) => getPlace(slug)).filter((place) => place !== undefined)
    : []
  const remainingPlaces = activeTrip
    ? PLACES.filter((place) => !activeTrip.placeSlugs.includes(place.slug))
    : []

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (name.trim().length < 2) {
      setNameError('Give your trip a name of at least 2 characters.')
      return
    }
    setNameError('')
    const id = createTrip(name, when || 'Dates not set')
    setSelectedTripId(id)
    setName('')
    setWhen('')
  }

  function handleAddPlace() {
    if (!activeTrip || !addSlug) return
    addPlaceToTrip(activeTrip.id, addSlug)
    setAddSlug('')
  }

  return (
    <>
      <section className="border-b border-border/60 bg-leaf/40">
        <div className="container-page py-10 sm:py-12">
          <div className="max-w-2xl">
            <p className="eyebrow text-gold-deep">
              <Briefcase className="size-3.5" aria-hidden="true" />
              My Trips
            </p>
            <h1 className="mt-3 font-display text-[2.4rem] leading-[1.06] font-semibold tracking-[-0.015em] text-forest-deep sm:text-5xl">
              Plan your Kerala days, calmly
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink/80">
              Group the places you are considering into trips. Routes, dates and bookings are not
              part of this phase — trips are simply a working shortlist saved on this device.
            </p>
          </div>
        </div>
      </section>

      <div className="container-page grid grid-cols-[minmax(0,1fr)] gap-6 py-8 sm:py-10 lg:grid-cols-[330px_minmax(0,1fr)] lg:gap-8">
        <aside className="min-w-0 space-y-4">
          <div className="card-surface p-5">
            <h2 className="font-display text-xl font-semibold text-forest-deep">Create a trip</h2>
            <form onSubmit={handleCreate} className="mt-4 space-y-3" noValidate>
              <div>
                <label htmlFor="trip-name" className="text-xs font-semibold text-ink">
                  Trip name
                </label>
                <input
                  id="trip-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Kochi & backwaters"
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={nameError ? 'trip-name-error' : undefined}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink outline-none placeholder:text-muted-foreground/80 focus-visible:border-forest/50 focus-visible:ring-3 focus-visible:ring-ring/20"
                />
                {nameError && (
                  <p id="trip-name-error" role="alert" className="mt-1.5 text-xs text-[#95401f]">
                    {nameError}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="trip-when" className="text-xs font-semibold text-ink">
                  When <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <input
                  id="trip-when"
                  value={when}
                  onChange={(event) => setWhen(event.target.value)}
                  placeholder="e.g. February 2027"
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink outline-none placeholder:text-muted-foreground/80 focus-visible:border-forest/50 focus-visible:ring-3 focus-visible:ring-ring/20"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-forest px-4 text-sm font-semibold text-ivory transition hover:bg-forest-deep"
              >
                <Plus className="size-4" aria-hidden="true" />
                Create trip
              </button>
            </form>
          </div>

          <div className="card-surface p-3">
            <h2 className="px-2 pt-2 pb-1.5 text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">
              Your trips
            </h2>
            {!hydrated ? (
              <div className="m-2 h-20 animate-pulse rounded-2xl bg-leaf" />
            ) : trips.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">
                No trips yet. Create one to start collecting places.
              </p>
            ) : (
              <ul className="space-y-1">
                {trips.map((trip) => {
                  const active = activeTrip?.id === trip.id
                  return (
                    <li key={trip.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedTripId(trip.id)}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'min-w-0 flex-1 rounded-2xl px-3 py-2.5 text-left transition',
                          active ? 'bg-leaf text-forest-deep' : 'hover:bg-sand/70',
                        )}
                      >
                        <span className="block truncate text-sm font-semibold">{trip.name}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {trip.when || 'Dates not set'} · {trip.placeSlugs.length}{' '}
                          {trip.placeSlugs.length === 1 ? 'place' : 'places'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteTrip(trip.id)
                        }}
                        aria-label={`Delete trip ${trip.name}`}
                        className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-[#fbe9df] hover:text-[#95401f]"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </aside>

        <section aria-label="Selected trip">
          {!hydrated ? (
            <div className="h-[420px] animate-pulse rounded-3xl bg-leaf" />
          ) : !activeTrip ? (
            <div className="card-surface flex flex-col items-center gap-3 px-6 py-16 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-leaf text-forest">
                <CalendarDays className="size-6" aria-hidden="true" />
              </span>
              <h2 className="font-display text-2xl font-semibold text-forest-deep">No trip selected</h2>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                Create a trip on the left, then add accessible places to it from here or from any
                place record.
              </p>
              <Link
                href="/accessible-travel"
                className="mt-1 inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-ivory transition hover:bg-forest-deep"
              >
                Browse places
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="card-surface overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 bg-leaf/40 px-5 py-5 sm:px-7">
                <div>
                  <p className="eyebrow text-gold-deep">Trip plan · demonstration</p>
                  <h2 className="mt-2 font-display text-3xl font-semibold text-forest-deep">
                    {activeTrip.name}
                  </h2>
                  <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <CalendarDays className="size-4 text-gold-deep" aria-hidden="true" />
                    {activeTrip.when || 'Dates not set'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditing({ id: activeTrip.id, name: activeTrip.name, when: activeTrip.when })}
                  className="ml-auto rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-semibold text-forest-deep hover:bg-leaf"
                >
                  Edit trip
                </button>
                <span className="rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-semibold text-forest-deep">
                  {tripPlaces.length} {tripPlaces.length === 1 ? 'place' : 'places'}
                </span>
              </div>

              <div className="p-5 sm:p-7">
                {editing?.id === activeTrip.id && (
                  <form
                    className="mb-5 flex flex-col gap-2 rounded-2xl border border-border/80 bg-background/60 p-4 sm:flex-row sm:items-end"
                    onSubmit={(event) => {
                      event.preventDefault()
                      if (editing.name.trim().length < 2) return
                      updateTrip(editing.id, { name: editing.name.trim(), when: editing.when.trim() })
                      setEditing(null)
                    }}
                  >
                    <label className="min-w-0 flex-1 text-xs font-semibold text-ink">
                      Trip name
                      <input required minLength={2} value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} className="mt-1 h-11 w-full rounded-xl border border-border bg-card px-3 text-sm font-normal" />
                    </label>
                    <label className="min-w-0 flex-1 text-xs font-semibold text-ink">
                      When
                      <input value={editing.when} onChange={(event) => setEditing({ ...editing, when: event.target.value })} className="mt-1 h-11 w-full rounded-xl border border-border bg-card px-3 text-sm font-normal" />
                    </label>
                    <button type="submit" className="h-11 rounded-full bg-forest px-5 text-sm font-semibold text-ivory">Save</button>
                    <button type="button" onClick={() => setEditing(null)} className="h-11 rounded-full border border-border px-4 text-sm font-semibold">Cancel</button>
                  </form>
                )}
                {tripPlaces.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-background/60 px-5 py-10 text-center">
                    <p className="font-display text-xl font-semibold text-forest-deep">
                      This trip is empty for now
                    </p>
                    <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                      Add a place below, or open any place record and use “Add to a trip”.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {tripPlaces.map((place) => (
                      <li
                        key={place!.slug}
                        className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-background/70 p-3"
                      >
                        <span className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-leaf sm:w-28">
                          <Image
                            src={place!.images[0].src}
                            alt=""
                            fill
                            sizes="112px"
                            className="object-cover"
                          />
                        </span>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/places/${place!.slug}`}
                            className="inline-flex items-center gap-1 font-display text-lg font-semibold text-ink underline-offset-4 hover:text-forest-deep hover:underline"
                          >
                            {place!.name}
                            <ArrowUpRight className="size-3.5" aria-hidden="true" />
                          </Link>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="size-3.5 text-gold-deep" aria-hidden="true" />
                            {place!.area}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <StatusBadge status={place!.status} size="sm" />
                            <span className="text-xs text-muted-foreground">
                              Updated {formatUpdated(place!.updated)}
                            </span>
                          </div>
                        </div>
                        <span className="flex flex-col">
                          {([-1, 1] as const).map((step) => (
                            <button
                              key={step}
                              type="button"
                              disabled={activeTrip.placeSlugs.indexOf(place!.slug) === (step < 0 ? 0 : activeTrip.placeSlugs.length - 1)}
                              onClick={() => movePlace(activeTrip.id, place!.slug, step)}
                              aria-label={`Move ${place!.name} ${step < 0 ? 'up' : 'down'}`}
                              className="grid size-8 place-items-center rounded-full text-forest hover:bg-leaf disabled:opacity-30"
                            >
                              {step < 0 ? '↑' : '↓'}
                            </button>
                          ))}
                        </span>
                        <button
                          type="button"
                          onClick={() => removePlaceFromTrip(activeTrip.id, place!.slug)}
                          aria-label={`Remove ${place!.name} from ${activeTrip.name}`}
                          className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-[#fbe9df] hover:text-[#95401f]"
                        >
                          <X className="size-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-5 rounded-2xl border border-border/80 bg-background/60 p-5">
                  <label htmlFor="add-place-to-trip" className="text-sm font-semibold text-ink">
                    Add a place to {activeTrip.name}
                  </label>
                  <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                    <select
                      id="add-place-to-trip"
                      value={addSlug}
                      onChange={(event) => setAddSlug(event.target.value)}
                      className="h-11 w-full min-w-0 flex-1 rounded-full border border-border bg-card px-4 text-sm text-ink outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                    >
                      <option value="">Choose a place…</option>
                      {remainingPlaces.map((place) => (
                        <option key={place.slug} value={place.slug}>
                          {place.name} — {place.area}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (!addSlug) {
                          pushToast({
                            tone: 'info',
                            title: 'Pick a place first',
                            description: 'Choose a place from the list to add it to this trip.',
                          })
                          return
                        }
                        handleAddPlace()
                      }}
                      disabled={remainingPlaces.length === 0}
                      className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-ivory transition hover:bg-forest-deep disabled:opacity-50"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      Add to trip
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Adding a place does not mean it suits your access needs — read its status and
                    missing information first.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
