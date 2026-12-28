import Image from 'next/image'
import Link from 'next/link'
import {
  Accessibility,
  ArrowRight,
  Compass,
  Landmark,
  ShieldCheck,
  Sparkles,
  Trees,
} from 'lucide-react'
import { CategoryCards } from '@/components/category-cards'
import { PlaceCard } from '@/components/place-card'
import { SearchBar } from '@/components/search-bar'
import { StatusBadge } from '@/components/status-badge'
import { DEMO_NOTICE, STATUS_META } from '@/lib/accessibility'
import { getPlaceBySlug } from '@/lib/data/places'
import { UTTAR_PRADESH_PLACES } from '@/lib/places-uttar-pradesh'
import type { AccessibilityStatus } from '@/lib/types'

const STATUS_ORDER: AccessibilityStatus[] = [
  'verified',
  'provider',
  'community',
  'not-verified',
  'unknown',
  'recheck',
]

const UP_CITY_COLLECTIONS = [
  {
    city: 'Varanasi & Sarnath',
    subtitle: 'Riverfront ghats, Kashi corridor & Buddhist heritage',
    image: '/images/uttar-pradesh/varanasi-ghats.jpg',
    slug: 'kashi-vishwanath-corridor',
  },
  {
    city: 'Agra & Fatehpur Sikri',
    subtitle: 'Mughal marble monuments & sandstone gateways',
    image: '/images/uttar-pradesh/taj-mahal-agra.jpg',
    slug: 'taj-mahal-east-gate',
  },
  {
    city: 'Lucknow',
    subtitle: 'Awadhi arched halls, Rumi Darwaza & shaded gardens',
    image: '/images/uttar-pradesh/bara-imambara-lucknow.jpg',
    slug: 'bara-imambara-lucknow',
  },
  {
    city: 'Ayodhya',
    subtitle: 'Temple complex & illuminated Saryu riverfront ghats',
    image: '/images/uttar-pradesh/ram-mandir-ayodhya.jpg',
    slug: 'ram-mandir-ayodhya',
  },
  {
    city: 'Mathura & Vrindavan',
    subtitle: 'Marble shrines, sandstone cenotaphs & Yamuna ghats',
    image: '/images/uttar-pradesh/prem-mandir-vrindavan.jpg',
    slug: 'prem-mandir-vrindavan',
  },
  {
    city: 'Prayagraj & Bundelkhand',
    subtitle: 'Triveni Sangam, cable-stayed bridge & Jhansi Fort',
    image: '/images/uttar-pradesh/triveni-sangam-prayagraj.jpg',
    slug: 'triveni-sangam-prayagraj',
  },
]

const FEATURED_UP_SLUGS = [
  'taj-mahal-east-gate',
  'kashi-vishwanath-corridor',
  'bara-imambara-lucknow',
  'ram-mandir-ayodhya',
  'kusum-sarovar-mathura',
  'sarnath-stupa',
]

export function UttarPradeshHome() {
  return (
    <>
      {/* Heritage-inspired Split Arch Hero */}
      <section className="relative isolate overflow-hidden bg-[#591F23] text-[#FFFCF4]">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(85%_120%_at_10%_10%,rgba(196,154,82,0.22),transparent_60%)]"
        />
        <div className="container-page relative grid items-center gap-10 pt-14 pb-36 lg:grid-cols-[1.15fr_0.85fr] lg:pt-20 lg:pb-44">
          <div>
            <p className="eyebrow animate-rise text-[#E8CF9E]">
              <span className="h-px w-8 bg-[#C49A52]" aria-hidden="true" />
              Uttar Pradesh · Heritage &amp; Riverfronts
            </p>
            <h1 className="animate-rise mt-5 font-display text-[2.6rem] leading-[1.04] font-semibold tracking-[-0.02em] text-balance sm:text-6xl lg:text-[4.2rem]">
              Timeless Uttar Pradesh, navigated with <span className="text-[#E8CF9E] italic">clarity</span>.
            </h1>
            <p className="animate-rise mt-6 max-w-xl text-base leading-relaxed text-[#FFFCF4]/85 sm:text-lg">
              Explore Varanasi&apos;s ghats, Agra&apos;s monuments, Lucknow&apos;s Awadhi
              courtyards, Ayodhya, Mathura and Prayagraj — with honest accessibility notes, crowd
              patterns and local transit routes.
            </p>

            <div className="animate-rise mt-8 flex flex-wrap gap-3">
              <Link
                href="/accessible-travel?region=uttar-pradesh"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#C49A52] px-6 text-sm font-semibold text-[#392D29] shadow-lg transition hover:bg-[#DFB977]"
              >
                Explore Uttar Pradesh
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/transport?region=uttar-pradesh"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[#FFFCF4]/30 bg-white/5 px-6 text-sm font-semibold text-[#FFFCF4] transition hover:border-[#C49A52] hover:bg-white/10"
              >
                <Compass className="size-4 text-[#E8CF9E]" aria-hidden="true" />
                UP transport &amp; routes
              </Link>
            </div>

            <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5 text-[13px] text-[#FFFCF4]/80">
              <li className="flex items-center gap-2">
                <Landmark className="size-4 text-[#E8CF9E]" aria-hidden="true" />
                {UTTAR_PRADESH_PLACES.length} UP demo destinations
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-[#E8CF9E]" aria-hidden="true" />
                Honest Unknown vs Not Verified status
              </li>
              <li className="flex items-center gap-2">
                <Accessibility className="size-4 text-[#E8CF9E]" aria-hidden="true" />
                E-rickshaw, metro &amp; step-free notes
              </li>
            </ul>
          </div>

          {/* Jharokha-inspired arched frame */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="relative aspect-[4/3] overflow-hidden rounded-t-[10rem] rounded-b-3xl border-4 border-[#C49A52]/70 shadow-2xl">
              <Image
                src="/images/uttar-pradesh/varanasi-ghats.jpg"
                alt="Historic stone ghats and temples along the Ganges riverfront in Varanasi"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 480px"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#392D29]/90 via-[#392D29]/30 to-transparent p-5 text-[#FFFCF4]">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E8CF9E]">
                  Ganga Riverfront · Varanasi
                </p>
                <p className="mt-1 text-sm text-[#FFFCF4]/90">
                  Step-free access varies sharply by ghat; Kashi Corridor offers lift &amp; ramp
                  access.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page relative z-10 -mt-24">
        <SearchBar className="mx-auto max-w-5xl" />
      </div>

      {/* City-based Collections */}
      <section className="container-page pt-14 sm:pt-16" aria-labelledby="up-cities-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-[#7C3035]">Explore by city &amp; circuit</p>
            <h2
              id="up-cities-heading"
              className="mt-2 font-display text-3xl font-semibold text-[#392D29] sm:text-4xl"
            >
              Six cultural circuits across Uttar Pradesh
            </h2>
          </div>
          <Link
            href="/accessible-travel?region=uttar-pradesh"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-[#B65D43] transition hover:bg-[#F1E2D9]"
          >
            Browse all UP records
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {UP_CITY_COLLECTIONS.map((item) => (
            <Link
              key={item.city}
              href={`/places/${item.slug}`}
              className="group relative overflow-hidden rounded-t-3xl rounded-b-xl border-2 border-[#C49A52]/45 bg-[#F2E9D9] transition hover:-translate-y-1 hover:border-[#B65D43]"
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                <Image
                  src={item.image}
                  alt={item.city}
                  fill
                  sizes="(max-width: 768px) 100vw, 380px"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#392D29]/80 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-[#FFFCF4]">
                  <h3 className="font-display text-xl font-semibold">{item.city}</h3>
                  <p className="mt-0.5 text-xs text-[#FFFCF4]/85">{item.subtitle}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Thematic Pillars: Heritage, Spirituality, Nature */}
      <section className="container-page pt-16" aria-labelledby="up-themes-heading">
        <h2
          id="up-themes-heading"
          className="font-display text-2xl font-semibold text-[#392D29] sm:text-3xl"
        >
          Heritage, spirituality &amp; wildlife sanctuaries
        </h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-[#C49A52]/45 bg-[#F2E9D9]/70 p-6">
            <Landmark className="size-6 text-[#7C3035]" aria-hidden="true" />
            <h3 className="mt-3 font-display text-xl font-semibold text-[#392D29]">
              Mughal, Awadhi &amp; Bundela Heritage
            </h3>
            <p className="mt-2 text-sm text-[#392D29]/80">
              Taj Mahal, Agra Fort, Buland Darwaza at Fatehpur Sikri, Bara Imambara and Jhansi Fort
              — with doorway and ramp notes kept distinct from assumptions.
            </p>
          </div>
          <div className="rounded-2xl border border-[#C49A52]/45 bg-[#F1E2D9]/70 p-6">
            <Sparkles className="size-6 text-[#B65D43]" aria-hidden="true" />
            <h3 className="mt-3 font-display text-xl font-semibold text-[#392D29]">
              Spiritual &amp; Pilgrimage Sites
            </h3>
            <p className="mt-2 text-sm text-[#392D29]/80">
              Varanasi, Sarnath, Ayodhya, Mathura, Vrindavan, Kushinagar and Triveni Sangam — with
              crowd intelligence to help plan calmer morning visits.
            </p>
          </div>
          <div className="rounded-2xl border border-[#C49A52]/45 bg-[#F2E9D9]/70 p-6">
            <Trees className="size-6 text-[#7C3035]" aria-hidden="true" />
            <h3 className="mt-3 font-display text-xl font-semibold text-[#392D29]">
              Terai Nature &amp; Wetlands
            </h3>
            <p className="mt-2 text-sm text-[#392D29]/80">
              Dudhwa National Park and Nawabganj Bird Sanctuary — clearly marking unverified trail
              surfaces as Unknown until checked.
            </p>
          </div>
        </div>
      </section>

      {/* Featured UP Places */}
      <section className="container-page pt-16 sm:pt-20" aria-labelledby="up-featured">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-[#7C3035]">Uttar Pradesh records</p>
            <h2
              id="up-featured"
              className="mt-2 font-display text-3xl font-semibold text-[#392D29] sm:text-4xl"
            >
              Featured destinations &amp; accessibility notes
            </h2>
          </div>
          <Link
            href="/accessible-travel?region=uttar-pradesh"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-[#B65D43] transition hover:bg-[#F1E2D9]"
          >
            See all {UTTAR_PRADESH_PLACES.length} UP places
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {FEATURED_UP_SLUGS.map((slug) => {
            const place = getPlaceBySlug(slug)
            return place ? <PlaceCard key={slug} place={place} /> : null
          })}
        </div>
      </section>

      {/* Categories & Status Guide */}
      <section className="container-page pt-16" aria-labelledby="up-categories">
        <h2
          id="up-categories"
          className="mb-6 font-display text-3xl font-semibold text-[#392D29]"
        >
          Filter by category
        </h2>
        <CategoryCards />
      </section>

      <section id="status-guide" className="container-page scroll-mt-24 pt-16">
        <div className="rounded-[2rem] border-2 border-[#C49A52]/40 bg-[#F2E9D9] px-6 py-10 sm:px-10">
          <p className="eyebrow text-[#7C3035]">Evidence &amp; Demo Transparency</p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-[#392D29] sm:text-3xl">
            How accessibility labels work across Uttar Pradesh
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#392D29]/80">{DEMO_NOTICE}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {STATUS_ORDER.map((status) => (
              <li
                key={status}
                className="flex flex-col gap-2 rounded-2xl border border-[#C49A52]/35 bg-[#FFFCF4] p-4"
              >
                <StatusBadge demo={false} status={status} />
                <p className="text-xs leading-relaxed text-[#392D29]/80">
                  {STATUS_META[status].description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
