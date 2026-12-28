'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  ArrowUpRight,
  Camera,
  CheckCircle2,
  CircleAlert,
  CircleHelp,
  Clock,
  FileCheck2,
  Info,
  RefreshCw,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react'
import { useApp } from '@/components/app-provider'
import { StatusBadge } from '@/components/status-badge'
import { ALL_PLACES as PLACES, getPlaceBySlug as getPlace } from '@/lib/data/places'
import { reportTypeLabel } from '@/lib/accessibility'
import type { ReportSubmission, ReportType } from '@/lib/types'
import { cn } from '@/lib/utils'

const REPORT_TYPES: { id: ReportType; label: string; description: string; icon: typeof CircleAlert }[] = [
  {
    id: 'temporary',
    label: 'Temporary problem',
    description: 'Lift out of order, ramp blocked, works in progress.',
    icon: Clock,
  },
  {
    id: 'update',
    label: 'Update existing information',
    description: 'A detail has changed — a new entrance, toilet or lift.',
    icon: RefreshCw,
  },
  {
    id: 'missing',
    label: 'Missing information',
    description: 'Something important has not been recorded yet.',
    icon: CircleHelp,
  },
  {
    id: 'incorrect',
    label: 'Incorrect information',
    description: 'What is shown is wrong or out of date.',
    icon: ShieldAlert,
  },
]

const AREAS = ['Mobility', 'Vision', 'Hearing', 'Sensory & cognitive', 'General', 'Not sure']

interface PhotoPreview {
  id: string
  name: string
  url: string
}

/** Today in the visitor's own time zone, as yyyy-mm-dd. */
function todayIso(): string {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function formatSubmitted(timestamp: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp))
}

export function ReportView() {
  const searchParams = useSearchParams()
  const { addReport, reports, hydrated } = useApp()
  const initialPlace = searchParams.get('place') ?? ''
  const initialType = searchParams.get('type')
  const preselectType = REPORT_TYPES.some((item) => item.id === initialType) ? (initialType as ReportType) : ''

  const [type, setType] = useState<ReportType | ''>(preselectType)
  const [placeSlug, setPlaceSlug] = useState(initialPlace && getPlace(initialPlace) ? initialPlace : '')
  const [area, setArea] = useState('Not sure')
  const [description, setDescription] = useState('')
  const [visitDate, setVisitDate] = useState('')
  const [photos, setPhotos] = useState<PhotoPreview[]>([])
  const [contributorName, setContributorName] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [errors, setErrors] = useState<{ type?: string; place?: string; description?: string; confirmed?: string; date?: string }>({})
  const [submitted, setSubmitted] = useState<ReportSubmission | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const resultRef = useRef<HTMLDivElement | null>(null)

  function setReportType(next: ReportType) {
    setType(next)
    setErrors((current) => ({ ...current, type: undefined }))
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    const room = 3 - photos.length
    const next = files.slice(0, Math.max(room, 0)).map((file) => ({
      id: `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      url: URL.createObjectURL(file),
    }))
    setPhotos((current) => [...current, ...next].slice(0, 3))
    event.target.value = ''
  }

  function removePhoto(id: string) {
    setPhotos((current) => {
      const target = current.find((photo) => photo.id === id)
      if (target) URL.revokeObjectURL(target.url)
      return current.filter((photo) => photo.id !== id)
    })
  }

  function resetForm() {
    photos.forEach((photo) => URL.revokeObjectURL(photo.url))
    setPhotos([])
    setType('')
    setArea('Not sure')
    setDescription('')
    setVisitDate('')
    setContributorName('')
    setConfirmed(false)
    setErrors({})
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: typeof errors = {}
    if (!type) nextErrors.type = 'Choose what kind of report this is.'
    if (!placeSlug) nextErrors.place = 'Choose the place you are reporting about.'
    if (visitDate && visitDate > todayIso()) nextErrors.date = 'The visit date cannot be in the future.'
    if (description.trim().length < 20) {
      nextErrors.description = 'Please describe what you observed in at least 20 characters.'
    }
    if (!confirmed) nextErrors.confirmed = 'Please confirm that this report can be reviewed as demonstration data.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const report = addReport({
      placeSlug,
      type: type as ReportType,
      area,
      description: description.trim(),
      visitDate: visitDate || null,
      photos: photos.map((photo) => photo.name),
      contributorName: contributorName.trim(),
    })
    resetForm()
    setSubmitted(report)
    window.setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
  }

  return (
    <>
      <section className="border-b border-border/60 bg-leaf/40">
        <div className="container-page py-10 sm:py-12">
          <div className="max-w-3xl">
            <p className="eyebrow text-gold-deep">
              <CircleAlert className="size-3.5" aria-hidden="true" />
              Community reporting
            </p>
            <h1 className="mt-3 font-display text-[2.4rem] leading-[1.06] font-semibold tracking-[-0.015em] text-forest-deep text-balance sm:text-5xl">
              Help keep accessibility information accurate.
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink/80">
              Report a temporary problem, update an existing detail, fill a gap or flag something
              that looks wrong. Every submission is marked <strong>Pending review</strong> — nothing
              becomes Verified until it has been checked.
            </p>
          </div>
        </div>
      </section>

      <div className="container-page grid gap-6 py-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-8">
        <div className="min-w-0 space-y-6">
          <div ref={resultRef} className="scroll-mt-24">
            {submitted ? (
              <section
                className="card-surface animate-rise p-7 text-center"
                aria-live="polite"
                aria-label="Report submitted"
              >
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-leaf text-forest">
                  <CheckCircle2 className="size-8" aria-hidden="true" />
                </span>
                <p className="eyebrow mt-4 text-gold-deep">Thank you</p>
                <h2 className="mt-2 font-display text-3xl font-semibold text-forest-deep">
                  Your report is saved on this device
                </h2>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink/80">
                  We have noted your report about{' '}
                  <strong className="font-semibold">{getPlace(submitted.placeSlug)?.name ?? 'this place'}</strong>.
                  This demo has no reviewers, so it stays labelled <strong className="font-semibold">Pending review</strong>{' '}
                  and is not sent anywhere.
                </p>
                <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold-soft/60 px-4 py-2 text-sm font-semibold text-gold-deep">
                  Reference {submitted.reference}
                  <span className="rounded-full bg-card px-2 py-0.5 text-xs font-bold tracking-wide uppercase">
                    Pending review
                  </span>
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSubmitted(null)}
                    className="inline-flex h-11 items-center justify-center rounded-full bg-forest px-5 text-sm font-semibold text-ivory transition hover:bg-forest-deep"
                  >
                    Submit another report
                  </button>
                  <Link
                    href={`/places/${submitted.placeSlug}`}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-border bg-background px-5 text-sm font-semibold text-forest-deep transition hover:bg-leaf"
                  >
                    View the place record
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </section>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="card-surface p-5 sm:p-7">
                <h2 className="font-display text-2xl font-semibold text-forest-deep">Report accessibility information</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Fields marked with an asterisk are required. Please describe what you personally
                  observed, with as much detail as you can.
                </p>

                <fieldset className="mt-6">
                  <legend className="text-sm font-semibold text-ink">
                    What are you reporting? <span aria-hidden="true">*</span>
                  </legend>
                  <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                    {REPORT_TYPES.map((item) => {
                      const active = type === item.id
                      const Icon = item.icon
                      return (
                        <label
                          key={item.id}
                          className={cn(
                            'flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest',
                            active
                              ? 'border-forest bg-leaf/60 ring-2 ring-forest/15'
                              : 'border-border bg-background/60 hover:border-forest/30 hover:bg-leaf/30',
                          )}
                        >
                          <input
                            type="radio"
                            name="report-type"
                            value={item.id}
                            checked={active}
                            onChange={() => setReportType(item.id)}
                            className="sr-only"
                          />
                          <span
                            className={cn(
                              'grid size-9 shrink-0 place-items-center rounded-full',
                              active ? 'bg-forest text-ivory' : 'bg-sand text-gold-deep',
                            )}
                          >
                            <Icon className="size-4" aria-hidden="true" />
                          </span>
                          <span>
                            <span className="block text-sm font-semibold text-ink">{item.label}</span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                              {item.description}
                            </span>
                          </span>
                        </label>
                      )
                    })}
                  </div>
                  {errors.type && (
                    <p role="alert" className="mt-2 text-xs font-medium text-[#95401f]">
                      {errors.type}
                    </p>
                  )}
                </fieldset>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="report-place" className="text-sm font-semibold text-ink">
                      Place <span aria-hidden="true">*</span>
                    </label>
                    <select
                      id="report-place"
                      value={placeSlug}
                      onChange={(event) => {
                        setPlaceSlug(event.target.value)
                        setErrors((current) => ({ ...current, place: undefined }))
                      }}
                      aria-invalid={Boolean(errors.place)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink outline-none focus-visible:border-forest/50 focus-visible:ring-3 focus-visible:ring-ring/20"
                    >
                      <option value="">Choose a place…</option>
                      {PLACES.map((place) => (
                        <option key={place.slug} value={place.slug}>
                          {place.name} — {place.area}
                        </option>
                      ))}
                    </select>
                    {errors.place && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#95401f]">
                        {errors.place}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="report-area" className="text-sm font-semibold text-ink">
                      Which area does it relate to?
                    </label>
                    <select
                      id="report-area"
                      value={area}
                      onChange={(event) => setArea(event.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink outline-none focus-visible:border-forest/50 focus-visible:ring-3 focus-visible:ring-ring/20"
                    >
                      {AREAS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-4">
                  <label htmlFor="report-description" className="text-sm font-semibold text-ink">
                    What did you observe? <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="report-description"
                    maxLength={2000}
                    rows={5}
                    value={description}
                    onChange={(event) => {
                      setDescription(event.target.value)
                      setErrors((current) => ({ ...current, description: undefined }))
                    }}
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby="report-description-help"
                    placeholder="For example: the ramp at the north gate was blocked by scaffolding on 12 December; staff said it would be in place for two weeks."
                    className="mt-1.5 w-full resize-y rounded-2xl border border-border bg-background px-3.5 py-3 text-sm leading-relaxed text-ink outline-none placeholder:text-muted-foreground/75 focus-visible:border-forest/50 focus-visible:ring-3 focus-visible:ring-ring/20"
                  />
                  <div className="mt-1.5 flex items-start justify-between gap-3">
                    <p id="report-description-help" className="text-xs leading-relaxed text-muted-foreground">
                      Include where you were, what you saw and when. Minimum 20 characters.
                    </p>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {description.trim().length} / 20+
                    </span>
                  </div>
                  {errors.description && (
                    <p role="alert" className="mt-1.5 text-xs font-medium text-[#95401f]">
                      {errors.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="report-date" className="text-sm font-semibold text-ink">
                      When did you visit? <span className="font-normal text-muted-foreground">(optional)</span>
                    </label>
                    <input
                      id="report-date"
                      type="date"
                      value={visitDate}
                      max={todayIso()}
                      onChange={(event) => setVisitDate(event.target.value)}
                      aria-invalid={Boolean(errors.date)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink outline-none focus-visible:border-forest/50 focus-visible:ring-3 focus-visible:ring-ring/20"
                    />
                    {errors.date && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#95401f]">
                        {errors.date}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="report-name" className="text-sm font-semibold text-ink">
                      Your name <span className="font-normal text-muted-foreground">(optional)</span>
                    </label>
                    <input
                      id="report-name"
                      value={contributorName}
                      onChange={(event) => setContributorName(event.target.value)}
                      placeholder="Shown as “Community contributor” if left blank"
                      className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink outline-none placeholder:text-muted-foreground/75 focus-visible:border-forest/50 focus-visible:ring-3 focus-visible:ring-ring/20"
                    />
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-sm font-semibold text-ink">
                    Add photos <span className="font-normal text-muted-foreground">(optional, up to 3)</span>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <input
                      ref={fileInputRef}
                      id="report-photos"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotoChange}
                      disabled={photos.length >= 3}
                      className="sr-only"
                    />
                    <label
                      htmlFor="report-photos"
                      className={cn(
                        'inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-dashed border-forest/40 bg-leaf/40 px-5 text-sm font-semibold text-forest-deep transition hover:bg-leaf',
                        photos.length >= 3 && 'pointer-events-none opacity-50',
                      )}
                    >
                      <Upload className="size-4" aria-hidden="true" />
                      Upload photos
                    </label>
                    <span className="text-xs text-muted-foreground">
                      Demo only — photos stay in this browser and are not uploaded.
                    </span>
                  </div>

                  {photos.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-3">
                      {photos.map((photo) => (
                        <li key={photo.id} className="relative h-20 w-28 overflow-hidden rounded-xl border border-border bg-leaf">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photo.url} alt={photo.name} className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removePhoto(photo.id)}
                            aria-label={`Remove photo ${photo.name}`}
                            className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-forest-night/75 text-ivory backdrop-blur transition hover:bg-forest-night"
                          >
                            <X className="size-3.5" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-6 rounded-2xl border border-border/80 bg-background/60 p-4">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(event) => {
                        setConfirmed(event.target.checked)
                        setErrors((current) => ({ ...current, confirmed: undefined }))
                      }}
                      className="mt-0.5 size-4.5 rounded border-input accent-[#356b4a]"
                    />
                    <span className="text-[13px] leading-relaxed text-ink/85">
                      I understand this report will be marked <strong>Pending review</strong>, that
                      it is stored only on this device for the prototype, and that it is
                      demonstration data rather than a verified claim. <span aria-hidden="true">*</span>
                    </span>
                  </label>
                  {errors.confirmed && (
                    <p role="alert" className="mt-2 text-xs font-medium text-[#95401f]">
                      {errors.confirmed}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-forest px-7 text-sm font-semibold text-ivory transition hover:bg-forest-deep"
                  >
                    <FileCheck2 className="size-4" aria-hidden="true" />
                    Submit report for review
                  </button>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    You will get a reference number to recognise your report.
                  </p>
                </div>
              </form>
            )}
          </div>

          <section className="card-surface p-5 sm:p-7" aria-labelledby="your-reports">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="your-reports" className="font-display text-2xl font-semibold text-forest-deep">
                Your reports in this session
              </h2>
              <span className="rounded-full bg-sand px-3 py-1 text-xs font-semibold text-gold-deep">
                {hydrated ? reports.length : 0} submitted
              </span>
            </div>
            {!hydrated ? (
              <div className="mt-4 h-24 animate-pulse rounded-2xl bg-leaf" />
            ) : reports.length === 0 ? (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                No reports yet. When you submit one, it will appear here with its reference number
                and a <strong className="font-semibold text-ink">Pending review</strong> label.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {reports.map((report) => (
                  <li key={report.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold-soft/60 px-2.5 py-1 text-xs font-bold tracking-wide text-gold-deep uppercase">
                        <Clock className="size-3.5" aria-hidden="true" />
                        Pending review
                      </span>
                      <span className="text-xs font-semibold text-ink">{report.reference}</span>
                      <span className="text-xs text-muted-foreground">
                        {reportTypeLabel(report.type)} · {getPlace(report.placeSlug)?.name}
                      </span>
                      <span className="ml-auto text-xs text-muted-foreground">
                        {formatSubmitted(report.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-ink/80">{report.description}</p>
                    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>Area: {report.area}</span>
                      {report.visitDate && <span>Visited: {report.visitDate}</span>}
                      {report.photos.length > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Camera className="size-3" aria-hidden="true" />
                          {report.photos.length} {report.photos.length === 1 ? 'photo' : 'photos'} attached
                        </span>
                      )}
                      <span>
                        Contributor: {report.contributorName || 'Community contributor'}
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card-surface p-5">
            <h2 className="font-display text-xl font-semibold text-forest-deep">What happens next</h2>
            <ol className="mt-4 space-y-4">
              <li className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-forest text-xs font-bold text-ivory">
                  1
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">Pending review</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    In this demo your report is saved only in this browser, and shown on the place page as unreviewed.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-forest text-xs font-bold text-ivory">
                  2
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">In a live release: checked</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    A reviewer would compare it with the record. No review service exists in this prototype.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-forest text-xs font-bold text-ivory">
                  3
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">In a live release: published</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    Accepted reports would show as Community Reported. Nothing is published from this demo.
                  </p>
                </div>
              </li>
            </ol>
          </div>

          <div className="rounded-3xl border border-gold/35 bg-gold-soft/45 p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-gold-deep">
              <Info className="size-4" aria-hidden="true" />
              Phase 1 prototype
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink/80">
              Submissions are stored only in this browser so you can test the flow. No report is
              sent to Travelerly or any venue, and photo files are not uploaded anywhere.
            </p>
          </div>

          <div className="card-surface p-5">
            <h2 className="font-display text-xl font-semibold text-forest-deep">See it in context</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Status labels show how much weight to give each detail.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <StatusBadge status="verified" size="sm" />
              <StatusBadge status="provider" size="sm" />
              <StatusBadge status="community" size="sm" />
            </div>
            <Link
              href="/#status-guide"
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-forest underline-offset-4 hover:underline"
            >
              What each label means
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </>
  )
}
