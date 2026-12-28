import Link from 'next/link'
import { TreePalm } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Logo({
  variant = 'default',
  className,
  showTagline = true,
}: {
  variant?: 'default' | 'light'
  className?: string
  showTagline?: boolean
}) {
  const light = variant === 'light'
  return (
    <Link
      href="/"
      className={cn('group inline-flex items-center gap-3 rounded-xl', className)}
    >
      <span
        className={cn(
          'relative grid size-11 shrink-0 place-items-center rounded-full transition-transform duration-300 group-hover:-rotate-6',
          light ? 'bg-gold text-forest-night' : 'bg-forest text-ivory',
        )}
      >
        <TreePalm className="size-6" aria-hidden="true" strokeWidth={1.8} />
        <span
          aria-hidden="true"
          className={cn(
            'absolute -top-0.5 -right-0.5 size-3 rounded-full ring-2',
            light ? 'bg-ivory ring-forest-deep' : 'bg-gold ring-background',
          )}
        />
      </span>
      <span className="flex flex-col">
        <span
          className={cn(
            'font-display text-[1.6rem] font-semibold leading-none tracking-[-0.01em]',
            light ? 'text-ivory' : 'text-forest-deep',
          )}
        >
          Travelerly
        </span>
        {showTagline && (
          <span
            className={cn(
              'mt-1 whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.26em]',
              light ? 'text-gold-soft/80' : 'text-gold-deep',
            )}
          >
            Explore · Plan · Travel
          </span>
        )}
      </span>
      <span className="sr-only">, home</span>
    </Link>
  )
}
