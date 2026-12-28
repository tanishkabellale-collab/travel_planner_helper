import { BadgeCheck, Building2, CircleHelp, RefreshCw, ShieldAlert, Users } from 'lucide-react'
import { STATUS_META } from '@/lib/accessibility'
import type { AccessibilityStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

export const STATUS_ICON: Record<AccessibilityStatus, typeof BadgeCheck> = {
  verified: BadgeCheck,
  provider: Building2,
  community: Users,
  'not-verified': ShieldAlert,
  unknown: CircleHelp,
  recheck: RefreshCw,
}

export function StatusBadge({
  status,
  size = 'default',
  className,
  demo = true,
}: {
  status: AccessibilityStatus
  size?: 'default' | 'sm'
  className?: string
  /** Records are sample data, so badges say so. Turn off only in the label guide. */
  demo?: boolean
}) {
  const meta = STATUS_META[status]
  const Icon = STATUS_ICON[status]
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 font-semibold leading-none',
        size === 'sm' ? 'text-xs' : 'text-xs',
        meta.chip,
        className,
      )}
    >
      <Icon className={size === 'sm' ? 'size-3.5' : 'size-4'} aria-hidden="true" />
      {demo ? `Demo · ${meta.label}` : meta.label}
    </span>
  )
}

export const STATUS_DOT: Record<AccessibilityStatus, string> = {
  verified: 'bg-[#2f7a52]',
  provider: 'bg-[#3a6d9c]',
  community: 'bg-[#b98a35]',
  'not-verified': 'bg-[#a08c68]',
  unknown: 'bg-[#9b958a]',
  recheck: 'bg-[#c25a2f]',
}
