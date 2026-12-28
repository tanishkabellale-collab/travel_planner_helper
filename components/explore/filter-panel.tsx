'use client'

import { useState } from 'react'
import {
  Accessibility,
  Brain,
  ChevronDown,
  Ear,
  Eye,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { FILTER_GROUPS, filterCountInCategory } from '@/lib/accessibility'
import type { AccessibilityGroupId, CategoryId, Place } from '@/lib/types'
import { cn } from '@/lib/utils'

const GROUP_ICON: Record<AccessibilityGroupId, typeof Accessibility> = {
  mobility: Accessibility,
  vision: Eye,
  hearing: Ear,
  sensory: Brain,
  general: ShieldCheck,
}

export function FilterPanel({
  filters,
  onToggle,
  onClear,
  onApply,
  places,
  category,
  resultCount,
  idPrefix = 'filters',
  className,
}: {
  filters: string[]
  onToggle: (key: string) => void
  onClear: () => void
  onApply?: () => void
  places: Place[]
  category: CategoryId | 'all'
  resultCount: number
  idPrefix?: string
  className?: string
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  return (
    <div
      className={cn(
        'flex max-h-full min-h-0 flex-col overflow-hidden rounded-3xl border border-border/80 bg-card shadow-[0_24px_60px_-40px_rgba(20,42,28,0.5)]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 bg-forest-deep px-3.5 py-3.5 text-ivory">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold whitespace-nowrap">
          <SlidersHorizontal className="size-4 shrink-0 text-gold" aria-hidden="true" />
          Accessibility Filters
        </h2>
        <button
          type="button"
          onClick={onClear}
          disabled={filters.length === 0}
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-1 text-xs font-medium whitespace-nowrap text-gold-soft transition hover:bg-white/10 hover:text-ivory disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="size-3" aria-hidden="true" />
          Clear All
        </button>
      </div>

      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-3 py-1.5">
        {FILTER_GROUPS.map((group) => {
          const Icon = GROUP_ICON[group.id]
          const isCollapsed = collapsed[group.id] ?? false
          const selectedInGroup = group.options.filter((option) => filters.includes(option.key)).length
          return (
            <div key={group.id} className="border-b border-border/60 py-2 last:border-b-0">
              <button
                type="button"
                onClick={() => setCollapsed((current) => ({ ...current, [group.id]: !isCollapsed }))}
                aria-expanded={!isCollapsed}
                aria-controls={`${idPrefix}-${group.id}`}
                className="flex w-full items-center gap-2.5 rounded-xl px-1.5 py-2 text-left transition hover:bg-leaf/50"
              >
                <span className="grid size-7 place-items-center rounded-full bg-leaf text-forest">
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                <span className="flex-1 text-sm font-semibold text-ink">
                  {group.label}
                  {selectedInGroup > 0 && (
                    <span className="ml-2 rounded-full bg-forest px-1.5 py-0.5 text-xs font-bold text-ivory">
                      {selectedInGroup}
                    </span>
                  )}
                </span>
                <ChevronDown
                  className={cn(
                    'size-4 text-muted-foreground transition-transform',
                    isCollapsed && '-rotate-90',
                  )}
                  aria-hidden="true"
                />
              </button>

              {!isCollapsed && (
                <ul id={`${idPrefix}-${group.id}`} className="mt-1 mb-1 space-y-0.5 pl-1.5">
                  {group.options.map((option) => {
                    const count = filterCountInCategory(places, category, option.key)
                    const checked = filters.includes(option.key)
                    const inputId = `${idPrefix}-${option.key}`
                    return (
                      <li key={option.key}>
                        <label
                          htmlFor={inputId}
                          className="group/field flex cursor-pointer items-start gap-2.5 rounded-lg px-1.5 py-1.5 transition hover:bg-leaf/50"
                          title={option.hint}
                        >
                          <Checkbox
                            id={inputId}
                            checked={checked}
                            onCheckedChange={() => onToggle(option.key)}
                            className="mt-0.5 data-checked:border-forest data-checked:bg-forest"
                          />
                          <span className="flex-1 text-[13px] leading-snug text-ink/90">
                            {option.label}
                            {option.hint && (
                              <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                                {option.hint}
                              </span>
                            )}
                          </span>
                          <span
                            className="mt-0.5 rounded-full bg-sand px-1.5 py-0.5 text-xs font-semibold tabular-nums text-gold-deep"
                            aria-label={`${count} ${count === 1 ? 'place matches' : 'places match'}`}
                          >
                            {count}
                          </span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )
        })}
      </div>

      <div className="border-t border-border/70 bg-card p-3">
        <p className="mb-2 px-1 text-center text-xs leading-relaxed text-muted-foreground">
          Filters only match places where a detail has a positive entry (Verified, Provider or
          Community reported).
        </p>
        <button
          type="button"
          onClick={onApply}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-forest px-4 text-sm font-semibold text-ivory transition hover:bg-forest-deep"
        >
          Show results
          <span className="rounded-full bg-black/25 px-2 py-0.5 text-xs tabular-nums">{resultCount}</span>
        </button>
      </div>
    </div>
  )
}
