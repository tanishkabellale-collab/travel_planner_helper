'use client'

import { AlertTriangle, Ban, Flag, Lock, ShieldCheck, Users } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { useApp } from '@/components/app-provider'
import { useFeatureData } from '@/components/feature-data-provider'
import { useRegion } from '@/components/region-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { evaluateCompanionEligibility } from '@/lib/companions/safety'
import type { RegionId } from '@/lib/types'

export function CompanionsView() {
  const { profile, updateProfile, activeDestinationState } = useRegion()
  const {
    preferences,
    groups,
    blockedIds,
    safetyReports,
    savePreferences,
    createGroup,
    leaveGroup,
    blockUser,
    submitSafetyReport,
  } = useFeatureData()
  const { pushToast } = useApp()

  const eligibility = evaluateCompanionEligibility({
    ageGroup: profile.ageGroup,
    ageAssuranceStatus: profile.ageAssuranceStatus,
    companionOptIn: profile.companionOptIn,
  })

  const [activitiesInput, setActivitiesInput] = useState(preferences.activities.join(', '))
  const [datesInput, setDatesInput] = useState(preferences.generalDates)
  const [langInput, setLangInput] = useState(preferences.preferredLanguage)
  const [accessNotes, setAccessNotes] = useState(preferences.accessibilityNotes)
  const [prefMessage, setPrefMessage] = useState<string | null>(null)

  const [groupTitle, setGroupTitle] = useState('')
  const [groupRegion, setGroupRegion] = useState<RegionId>(activeDestinationState)
  const [groupDates, setGroupDates] = useState('')
  const [groupDesc, setGroupDesc] = useState('')

  const [reportTarget, setReportTarget] = useState('')
  const [reportReason, setReportReason] = useState('Inappropriate content or safety concern')
  const [reportDetails, setReportDetails] = useState('')

  function handleSavePrefs(e: React.FormEvent) {
    e.preventDefault()
    const res = savePreferences({
      ...preferences,
      preferredRegion: activeDestinationState,
      activities: activitiesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      generalDates: datesInput.trim(),
      preferredLanguage: langInput.trim(),
      accessibilityNotes: accessNotes.trim(),
      discoverable: eligibility.eligibleForAdultDiscovery && profile.companionOptIn,
    })
    setPrefMessage(res.ok ? 'Preferences saved locally.' : (res.error ?? 'Could not save.'))
    if (res.ok) pushToast({ tone: 'success', title: 'Travel preferences saved' })
  }

  function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault()
    if (!groupTitle.trim() || !groupDesc.trim()) return
    createGroup({
      regionId: groupRegion,
      title: groupTitle.trim(),
      generalDates: groupDates.trim() || 'Flexible dates',
      description: groupDesc.trim(),
    })
    setGroupTitle('')
    setGroupDates('')
    setGroupDesc('')
    pushToast({ tone: 'success', title: 'Family/known-companion trip group created' })
  }

  function handleSafetyReport(e: React.FormEvent) {
    e.preventDefault()
    if (!reportTarget.trim() || !reportDetails.trim()) return
    submitSafetyReport({
      targetType: 'content',
      targetId: reportTarget.trim(),
      reason: reportReason,
      details: reportDetails.trim(),
    })
    setReportTarget('')
    setReportDetails('')
    pushToast({ tone: 'success', title: 'Safety report queued for moderator review' })
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      {/* Header + Safety Banner */}
      <section className="rounded-3xl border border-sand bg-white p-6 md:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest">
          Feature 18 · Solo Traveller Support, Group Travel &amp; Safety
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-foreground sm:text-4xl">
          Safe travel preferences &amp; group planning
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-clay">
          Designed with strict age-aware protections: users under 18 cannot access stranger
          matching, adult meetups, or private stranger messaging. Exact live locations and contact
          details are never shared publicly, and real-world meetups remain disabled.
        </p>

        {/* Eligibility status card */}
        <div
          className={`mt-6 rounded-2xl border p-5 ${
            profile.ageGroup === 'minor'
              ? 'border-amber-300 bg-amber-50'
              : 'border-forest/25 bg-ivory-warm'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden />
              <div>
                <h2 className="font-semibold text-foreground">
                  Companion discovery status:{' '}
                  {eligibility.eligibleForAdultDiscovery ? 'Eligible (demo)' : 'Restricted'}
                </h2>
                <p className="mt-1 text-sm text-clay">{eligibility.reason}</p>
                <p className="mt-2 text-xs text-clay">
                  Current profile age setting:{' '}
                  <strong className="capitalize text-foreground">{profile.ageGroup}</strong> ·
                  Assurance:{' '}
                  <strong className="text-foreground">
                    {profile.ageAssuranceStatus.replace('_', ' ')}
                  </strong>
                </p>
              </div>
            </div>
            <Link
              href="/profile"
              className="rounded-full border border-forest px-4 py-2 text-xs font-semibold text-forest transition hover:bg-forest hover:text-ivory"
            >
              Manage profile settings
            </Link>
          </div>

          <div className="mt-4 border-t border-sand pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-clay">
              Safe alternatives available to all travellers:
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-foreground/90">
              {eligibility.safeAlternatives.map((alt) => (
                <li key={alt}>{alt}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Safe travel preferences */}
        <section className="rounded-3xl border border-sand bg-white p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-forest" aria-hidden />
            <h2 className="font-serif text-2xl font-semibold text-foreground">
              Optional travel preferences
            </h2>
          </div>
          <p className="mt-1 text-xs text-clay">
            Stored privately in this browser session. Never reveals phone numbers, email, or live
            GPS coordinates.
          </p>

          <form onSubmit={handleSavePrefs} className="mt-5 space-y-4">
            <div>
              <Label htmlFor="pref-activities">Preferred activities (comma-separated)</Label>
              <Input
                id="pref-activities"
                value={activitiesInput}
                onChange={(e) => setActivitiesInput(e.target.value)}
                placeholder="e.g. Heritage walks, boat cruises, accessible museums"
                className="mt-1 rounded-xl"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="pref-dates">General travel window</Label>
                <Input
                  id="pref-dates"
                  value={datesInput}
                  onChange={(e) => setDatesInput(e.target.value)}
                  placeholder="e.g. Mid-January (no exact street times)"
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="pref-lang">Preferred language</Label>
                <Input
                  id="pref-lang"
                  value={langInput}
                  onChange={(e) => setLangInput(e.target.value)}
                  placeholder="e.g. English, Malayalam, Hindi"
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="pref-access">Optional accessibility needs</Label>
              <Textarea
                id="pref-access"
                value={accessNotes}
                onChange={(e) => setAccessNotes(e.target.value)}
                rows={2}
                placeholder="e.g. Step-free routes, frequent seating stops"
                className="mt-1 rounded-xl"
              />
            </div>

            {profile.ageGroup !== 'minor' && (
              <label className="flex items-center gap-2 text-xs text-clay">
                <input
                  type="checkbox"
                  checked={profile.companionOptIn}
                  onChange={(e) => updateProfile({ companionOptIn: e.target.checked })}
                  className="h-4 w-4 rounded border-sand"
                />
                Opt-in to future verified-adult companion discovery (requires Supabase backend &amp;
                moderator age verification)
              </label>
            )}

            {prefMessage && <p className="text-xs font-medium text-forest">{prefMessage}</p>}

            <Button type="submit" className="rounded-full bg-forest text-ivory hover:bg-forest-dark">
              Save travel preferences
            </Button>
          </form>
        </section>

        {/* Family / Known-Companion Group Travel */}
        <section className="rounded-3xl border border-sand bg-white p-6">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-forest" aria-hidden />
            <h2 className="font-serif text-2xl font-semibold text-foreground">
              Private &amp; family group trips
            </h2>
          </div>
          <p className="mt-1 text-xs text-clay">
            Create private trip groups for family or known companions. Unsupervised adult-stranger
            matching is disabled.
          </p>

          <form onSubmit={handleCreateGroup} className="mt-5 space-y-3 rounded-2xl bg-ivory-warm p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="group-title">Group trip name</Label>
                <Input
                  id="group-title"
                  value={groupTitle}
                  onChange={(e) => setGroupTitle(e.target.value)}
                  placeholder="e.g. Family Heritage Trip"
                  required
                  className="mt-1 rounded-xl bg-white"
                />
              </div>
              <div>
                <Label htmlFor="group-region">Destination region</Label>
                <select
                  id="group-region"
                  value={groupRegion}
                  onChange={(e) => setGroupRegion(e.target.value as RegionId)}
                  className="mt-1 w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm"
                >
                  <option value="kerala">Kerala</option>
                  <option value="uttar-pradesh">Uttar Pradesh</option>
                </select>
              </div>
            </div>
            <div>
              <Label htmlFor="group-dates">General dates</Label>
              <Input
                id="group-dates"
                value={groupDates}
                onChange={(e) => setGroupDates(e.target.value)}
                placeholder="e.g. February 2027"
                className="mt-1 rounded-xl bg-white"
              />
            </div>
            <div>
              <Label htmlFor="group-desc">Shared itinerary summary</Label>
              <Textarea
                id="group-desc"
                value={groupDesc}
                onChange={(e) => setGroupDesc(e.target.value)}
                rows={2}
                placeholder="General places and accessibility pace..."
                required
                className="mt-1 rounded-xl bg-white"
              />
            </div>
            <Button type="submit" className="rounded-full bg-forest text-ivory hover:bg-forest-dark">
              Create group trip
            </Button>
          </form>

          <div className="mt-4 space-y-3">
            {groups.length === 0 ? (
              <p className="text-xs text-clay">No group trips created in this session yet.</p>
            ) : (
              groups.map((g) => (
                <div
                  key={g.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-sand bg-ivory-warm/60 p-4"
                >
                  <div>
                    <p className="font-semibold text-foreground">{g.title}</p>
                    <p className="text-xs text-clay">
                      {g.regionId === 'kerala' ? 'Kerala' : 'Uttar Pradesh'} · {g.generalDates}
                    </p>
                    <p className="mt-1 text-xs text-foreground/85">{g.description}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => leaveGroup(g.id)}
                    className="shrink-0 rounded-full text-xs"
                  >
                    Leave
                  </Button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Safety Reporting & Blocking */}
      <section className="rounded-3xl border border-sand bg-white p-6 md:p-8">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-forest" aria-hidden />
          <h2 className="font-serif text-2xl font-semibold text-foreground">
            Safety reporting &amp; blocking
          </h2>
        </div>
        <p className="mt-1 text-sm text-clay">
          Report inappropriate content or block an account. Reports enter the moderator review queue.
        </p>

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <form onSubmit={handleSafetyReport} className="space-y-3 rounded-2xl bg-ivory-warm p-4">
            <div>
              <Label htmlFor="safety-target">Item or reference to report</Label>
              <Input
                id="safety-target"
                value={reportTarget}
                onChange={(e) => setReportTarget(e.target.value)}
                placeholder="e.g. Listing or message reference"
                required
                className="mt-1 rounded-xl bg-white"
              />
            </div>
            <div>
              <Label htmlFor="safety-reason">Reason</Label>
              <select
                id="safety-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="mt-1 w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm"
              >
                <option>Inappropriate content or safety concern</option>
                <option>Misleading accessibility claim</option>
                <option>Suspected spam or harassment</option>
                <option>Age-safety concern</option>
              </select>
            </div>
            <div>
              <Label htmlFor="safety-details">Details</Label>
              <Textarea
                id="safety-details"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                rows={2}
                required
                className="mt-1 rounded-xl bg-white"
              />
            </div>
            <Button type="submit" className="rounded-full bg-forest text-ivory hover:bg-forest-dark">
              <Flag className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Submit safety report
            </Button>
          </form>

          <div className="space-y-3">
            <div className="rounded-2xl border border-sand bg-ivory-warm/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-clay">
                Quick block demo ({blockedIds.length} blocked)
              </p>
              <p className="mt-1 text-xs text-clay">
                Blocking prevents interactions with that ID in this session.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  blockUser('sample-user-demo')
                  pushToast({ tone: 'info', title: 'Sample user blocked locally' })
                }}
                className="mt-3 rounded-full text-xs"
              >
                <Ban className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Test block action
              </Button>
            </div>

            {safetyReports.length > 0 && (
              <div className="rounded-2xl border border-sand bg-ivory-warm/60 p-4 text-xs">
                <p className="font-semibold text-foreground">
                  Submitted safety reports ({safetyReports.length})
                </p>
                <ul className="mt-2 space-y-1 text-clay">
                  {safetyReports.map((sr) => (
                    <li key={sr.id}>
                      {sr.reason} — <span className="capitalize">{sr.moderationStatus}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
