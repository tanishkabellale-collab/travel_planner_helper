'use client'

import { Compass, Home, Palette, Shield, User } from 'lucide-react'
import { useApp } from '@/components/app-provider'
import { REGION_META, useRegion } from '@/components/region-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { AgeGroup, NativeStateOption, RegionId, ThemePreference } from '@/lib/types'

export function ProfileView() {
  const {
    profile,
    nativeState,
    activeDestinationState,
    preferredTheme,
    autoSwitchDestinationTheme,
    effectiveThemeRegion,
    setNativeState,
    setActiveDestinationState,
    setPreferredTheme,
    setAutoSwitchDestinationTheme,
    updateProfile,
    resetProfile,
  } = useRegion()
  const { pushToast } = useApp()

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <section className="rounded-3xl border border-sand bg-white p-6 md:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-forest">
          <User className="h-4 w-4" aria-hidden />
          Profile &amp; Regional Preferences
        </div>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-foreground sm:text-4xl">
          {profile.displayName}
        </h1>
        <p className="mt-2 text-sm text-clay">
          Your <strong>Native State</strong> controls your home dashboard experience, while{' '}
          <strong>Active Destination State</strong> controls the regional UI while exploring another
          state. Travelerly never infers your native state from GPS, IP address, or identity.
        </p>

        {/* Live theme status */}
        <div className="mt-6 grid gap-4 rounded-2xl border border-sand bg-ivory-warm p-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-clay">Native state</p>
            <p className="mt-1 font-medium text-foreground">
              {nativeState === 'other' ? 'Other / Neutral (Kerala fallback)' : REGION_META[nativeState].name}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-clay">
              Active destination
            </p>
            <p className="mt-1 font-medium text-foreground">
              {REGION_META[activeDestinationState].name}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-clay">
              Current UI theme
            </p>
            <p className="mt-1 font-semibold text-forest">
              {REGION_META[effectiveThemeRegion].name} UI
            </p>
          </div>
        </div>
      </section>

      {/* Regional Theme Settings */}
      <section className="rounded-3xl border border-sand bg-white p-6 md:p-8">
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-forest" aria-hidden />
          <h2 className="font-serif text-2xl font-semibold text-foreground">
            Regional UI &amp; state settings
          </h2>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <Label htmlFor="profile-native-state" className="flex items-center gap-1.5">
              <Home className="h-3.5 w-3.5 text-forest" aria-hidden />
              Native / home state
            </Label>
            <select
              id="profile-native-state"
              value={nativeState}
              onChange={(e) => {
                setNativeState(e.target.value as NativeStateOption)
                pushToast({ tone: 'success', title: 'Native state updated' })
              }}
              className="mt-1.5 w-full rounded-xl border border-sand bg-white px-3 py-2.5 text-sm"
            >
              <option value="kerala">Kerala (Ivory, Forest Green &amp; Gold)</option>
              <option value="uttar-pradesh">
                Uttar Pradesh (Ivory, Terracotta, Deep Red &amp; Gold)
              </option>
              <option value="other">Other / Not specified (Neutral fallback)</option>
            </select>
            <p className="mt-1 text-xs text-clay">
              Restored automatically whenever you return to the home dashboard.
            </p>
          </div>

          <div>
            <Label htmlFor="profile-active-dest" className="flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-forest" aria-hidden />
              Active destination state
            </Label>
            <select
              id="profile-active-dest"
              value={activeDestinationState}
              onChange={(e) => {
                setActiveDestinationState(e.target.value as RegionId)
                pushToast({ tone: 'success', title: 'Active destination updated' })
              }}
              className="mt-1.5 w-full rounded-xl border border-sand bg-white px-3 py-2.5 text-sm"
            >
              <option value="kerala">Kerala</option>
              <option value="uttar-pradesh">Uttar Pradesh</option>
            </select>
            <p className="mt-1 text-xs text-clay">
              Also updates automatically when you open a destination page in another state.
            </p>
          </div>

          <div>
            <Label htmlFor="profile-theme-override">Manual theme override</Label>
            <select
              id="profile-theme-override"
              value={preferredTheme}
              onChange={(e) => {
                setPreferredTheme(e.target.value as ThemePreference)
                pushToast({ tone: 'success', title: 'Theme preference updated' })
              }}
              className="mt-1.5 w-full rounded-xl border border-sand bg-white px-3 py-2.5 text-sm"
            >
              <option value="auto">Automatic (Home = Native, Exploring = Destination)</option>
              <option value="kerala">Always Kerala UI</option>
              <option value="uttar-pradesh">Always Uttar Pradesh UI</option>
            </select>
          </div>

          <div className="flex items-center pt-5">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-foreground">
              <input
                type="checkbox"
                checked={autoSwitchDestinationTheme}
                onChange={(e) => setAutoSwitchDestinationTheme(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-sand"
              />
              <span>
                <strong>Auto-switch UI when opening destination pages</strong>
                <span className="block text-xs text-clay">
                  Turn off to keep your native-state theme even while browsing another state.
                </span>
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* Account & Safety Info */}
      <section className="rounded-3xl border border-sand bg-white p-6 md:p-8">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-forest" aria-hidden />
          <h2 className="font-serif text-2xl font-semibold text-foreground">
            Traveller details &amp; age safety
          </h2>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="profile-name">Display name (local demo session)</Label>
            <Input
              id="profile-name"
              value={profile.displayName}
              onChange={(e) => updateProfile({ displayName: e.target.value })}
              className="mt-1.5 rounded-xl"
            />
          </div>
          <div>
            <Label htmlFor="profile-age-group">Age bracket (safety demonstration)</Label>
            <select
              id="profile-age-group"
              value={profile.ageGroup}
              onChange={(e) => updateProfile({ ageGroup: e.target.value as AgeGroup })}
              className="mt-1.5 w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm"
            >
              <option value="unknown">Not specified (companion matching restricted)</option>
              <option value="minor">Under 18 (stranger matching &amp; meetups blocked)</option>
              <option value="adult">18+ (still requires moderator verification)</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4 text-xs text-clay">
          <span>
            Prototype mode: persisted in browser localStorage. Server-side Supabase Auth &amp;
            password login are not active in this local demo build.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              resetProfile()
              pushToast({ tone: 'info', title: 'Profile preferences reset' })
            }}
            className="rounded-full"
          >
            Reset profile
          </Button>
        </div>
      </section>
    </div>
  )
}
