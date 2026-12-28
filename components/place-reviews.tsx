'use client'

import { CheckCircle2, Flag, Pencil, ShieldAlert, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '@/components/app-provider'
import { useFeatureData } from '@/components/feature-data-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface PlaceReviewsProps {
  placeSlug: string
  placeName: string
}

export function PlaceReviews({ placeSlug, placeName }: PlaceReviewsProps) {
  const { reviews, submitReview, editReview, deleteReview } = useFeatureData()
  const { pushToast } = useApp()

  const [rating, setRating] = useState(4)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [visitDate, setVisitDate] = useState('')
  const [hasEvidence, setHasEvidence] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editBody, setEditBody] = useState('')
  const [editRating, setEditRating] = useState(4)
  const [editVisitDate, setEditVisitDate] = useState('')

  const placeReviews = reviews.filter((r) => r.placeSlug === placeSlug)
  const publishedReviews = placeReviews.filter((r) => r.moderationStatus === 'approved')
  const pendingOrFlagged = placeReviews.filter((r) => r.moderationStatus !== 'approved')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const result = submitReview({
      placeSlug,
      rating,
      title,
      body,
      visitDate: visitDate || null,
      hasEvidence,
    })
    if (!result.ok) {
      setError(result.error ?? 'Could not submit review.')
      return
    }
    setTitle('')
    setBody('')
    setVisitDate('')
    setHasEvidence(false)
    pushToast({
      tone: 'success',
      title: result.review?.signals.length
        ? 'Review saved locally and flagged for moderator review'
        : 'Review saved locally (pending moderation)',
    })
  }

  function startEdit(id: string) {
    const target = placeReviews.find((r) => r.id === id)
    if (!target) return
    setEditingId(id)
    setEditTitle(target.title)
    setEditBody(target.body)
    setEditRating(target.rating)
    setEditVisitDate(target.visitDate ?? '')
  }

  function saveEdit(id: string) {
    editReview(id, {
      rating: editRating,
      title: editTitle,
      body: editBody,
      visitDate: editVisitDate || null,
    })
    setEditingId(null)
    pushToast({ tone: 'success', title: 'Review updated' })
  }

  return (
    <section
      aria-labelledby="reviews-heading"
      className="rounded-3xl border border-sand bg-white p-6 md:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest">
            Feature 11 · Review Trust
          </p>
          <h2 id="reviews-heading" className="mt-1 font-serif text-2xl font-semibold text-foreground">
            Traveller reviews &amp; trust signals
          </h2>
          <p className="mt-1 text-sm text-clay">
            Automated signals highlight patterns for human moderators — they never declare a review
            definitively fake on their own.
          </p>
        </div>
        <span className="rounded-full border border-sand bg-ivory-warm px-3 py-1 text-xs font-medium text-clay">
          {publishedReviews.length} published · {pendingOrFlagged.length} awaiting moderation
        </span>
      </div>

      {/* Review list */}
      <div className="mt-6 space-y-4">
        {placeReviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-sand bg-ivory-warm/70 p-5 text-sm text-clay">
            No reviews submitted for {placeName} in this browser session yet. Share a visit note
            below to test review trust signal detection and moderator review.
          </div>
        ) : (
          placeReviews.map((review) => {
            const isEditing = editingId === review.id
            return (
              <article
                key={review.id}
                className="rounded-2xl border border-sand bg-ivory-warm/60 p-5"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <Label htmlFor={`edit-rating-${review.id}`}>Rating</Label>
                      <select
                        id={`edit-rating-${review.id}`}
                        value={editRating}
                        onChange={(e) => setEditRating(Number(e.target.value))}
                        className="rounded-xl border border-sand bg-white px-3 py-1.5 text-sm"
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            {n} star{n === 1 ? '' : 's'}
                          </option>
                        ))}
                      </select>
                      <Input
                        type="date"
                        value={editVisitDate}
                        onChange={(e) => setEditVisitDate(e.target.value)}
                        className="w-auto rounded-xl bg-white"
                        aria-label="Visit date"
                      />
                    </div>
                    <Input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Review title"
                      className="rounded-xl bg-white"
                    />
                    <Textarea
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      rows={3}
                      className="rounded-xl bg-white"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => saveEdit(review.id)}
                        className="rounded-full bg-forest text-ivory hover:bg-forest-dark"
                      >
                        Save changes
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingId(null)}
                        className="rounded-full"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-forest/10 px-2.5 py-0.5 text-xs font-semibold text-forest">
                          <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
                          {review.rating}/5
                        </span>
                        <h3 className="font-semibold text-foreground">{review.title}</h3>
                        {review.visitVerified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-900">
                            <CheckCircle2 className="h-3 w-3" aria-hidden />
                            Verified visit
                          </span>
                        ) : (
                          <span className="rounded-full bg-sand/70 px-2.5 py-0.5 text-xs text-clay">
                            Unverified visit
                          </span>
                        )}
                        <span className="rounded-full border border-sand bg-white px-2.5 py-0.5 text-xs capitalize text-clay">
                          {review.moderationStatus.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => startEdit(review.id)}
                          aria-label={`Edit review ${review.title}`}
                          className="h-8 rounded-full px-2.5 text-xs text-clay hover:text-foreground"
                        >
                          <Pencil className="mr-1 h-3.5 w-3.5" aria-hidden />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            deleteReview(review.id)
                            pushToast({ tone: 'info', title: 'Review deleted' })
                          }}
                          aria-label={`Delete review ${review.title}`}
                          className="h-8 rounded-full px-2.5 text-xs text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden />
                          Delete
                        </Button>
                      </div>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-foreground/90">{review.body}</p>
                    <p className="mt-2 text-xs text-clay">
                      By {review.authorName}
                      {review.visitDate ? ` · Visited ${review.visitDate}` : ' · Visit date not provided'}
                    </p>

                    {review.signals.length > 0 && (
                      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-950">
                        <p className="flex items-center gap-1.5 font-semibold">
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
                          Trust signals flagged for human review:
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-5">
                          {review.signals.map((sig, i) => (
                            <li key={`${sig.signalType}-${i}`}>
                              <span className="font-medium uppercase">{sig.severity}</span>:{' '}
                              {sig.reason}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {review.moderationNotes && (
                      <p className="mt-2 text-xs text-forest">
                        Moderator note: {review.moderationNotes}
                      </p>
                    )}
                  </>
                )}
              </article>
            )
          })
        )}
      </div>

      {/* Submit review form */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-4 rounded-2xl border border-sand bg-ivory-warm p-5"
      >
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-forest" aria-hidden />
          <h3 className="font-semibold text-foreground">Submit a review for {placeName}</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="review-rating">Rating</Label>
            <select
              id="review-rating"
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} — {n === 5 ? 'Excellent' : n === 4 ? 'Good' : n === 3 ? 'Mixed' : n === 2 ? 'Difficult' : 'Poor'}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="review-visit-date">Visit date (optional)</Label>
            <Input
              id="review-visit-date"
              type="date"
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              max={new Date().toISOString().slice(0, 10)}
              className="mt-1 rounded-xl bg-white"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="review-title">Review summary</Label>
          <Input
            id="review-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Smooth ramp at main entrance, shaded benches"
            required
            className="mt-1 rounded-xl bg-white"
          />
        </div>

        <div>
          <Label htmlFor="review-body">Your experience</Label>
          <Textarea
            id="review-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share specific details about access, crowds, or facilities (at least 15 characters)."
            rows={3}
            required
            className="mt-1 rounded-xl bg-white"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-clay">
          <input
            type="checkbox"
            checked={hasEvidence}
            onChange={(e) => setHasEvidence(e.target.checked)}
            className="h-4 w-4 rounded border-sand"
          />
          I have a dated ticket/photo for moderator verification (never auto-marks as verified)
        </label>

        {error && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-clay">
            Stored locally in this browser session; new reviews enter pending moderation.
          </p>
          <Button type="submit" className="rounded-full bg-forest text-ivory hover:bg-forest-dark">
            Submit review
          </Button>
        </div>
      </form>
    </section>
  )
}
