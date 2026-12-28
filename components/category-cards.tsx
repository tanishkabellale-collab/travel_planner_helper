'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Building2, Bus, Check, Hotel, Landmark, UtensilsCrossed } from 'lucide-react'
import { CATEGORIES } from '@/lib/accessibility'
import type { CategoryId } from '@/lib/types'
import { cn } from '@/lib/utils'

const CATEGORY_ICONS = {
  attractions: Landmark,
  stays: Hotel,
  restaurants: UtensilsCrossed,
  facilities: Building2,
  transport: Bus,
} as const

export function CategoryCards({
  selected = 'all',
  onSelect,
}: {
  selected?: CategoryId | 'all'
  onSelect?: (category: CategoryId) => void
}) {
  return (
    <ul className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-5 lg:gap-4">
      {CATEGORIES.map((category) => {
        const Icon = CATEGORY_ICONS[category.id]
        const active = selected === category.id
        const inner = (
          <>
            <div className="relative h-28 w-full overflow-hidden rounded-t-[3.5rem] rounded-b-xl bg-leaf lg:h-32">
              <Image
                src={category.image}
                alt={category.imageAlt}
                fill
                sizes="(max-width: 640px) 60vw, (max-width: 1024px) 30vw, 240px"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              {active && (
                <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-forest text-ivory shadow">
                  <Check className="size-3.5" aria-hidden="true" />
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col items-center gap-1 px-1 pt-3 pb-1">
              <span className="flex items-center gap-1.5">
                <Icon
                  className={cn('size-4 shrink-0', active ? 'text-forest' : 'text-gold-deep')}
                  aria-hidden="true"
                />
                <span className="text-[15px] font-semibold leading-tight text-ink">{category.label}</span>
              </span>
              <span className="text-xs leading-relaxed text-muted-foreground">{category.blurb}</span>
            </div>
          </>
        )

        const shared = cn(
          'group flex h-full w-[172px] shrink-0 snap-start flex-col rounded-3xl border bg-card p-2.5 text-left shadow-[0_18px_40px_-32px_rgba(20,42,28,0.55)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_26px_50px_-28px_rgba(20,42,28,0.45)] sm:w-auto',
          active ? 'border-forest/50 bg-leaf/50' : 'border-border/80 hover:border-forest/30',
        )

        return (
          <li key={category.id} className="flex">
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(category.id)}
                aria-pressed={active}
                className={cn(shared, 'cursor-pointer')}
              >
                {inner}
              </button>
            ) : (
              <Link
                href={`/accessible-travel?category=${category.id}`}
                className={shared}
              >
                {inner}
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}
