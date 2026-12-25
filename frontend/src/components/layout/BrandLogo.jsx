import { Compass } from 'lucide-react';
import { config } from '../../services/config';
import { cn } from '../../utils/cn';

export function BrandLogo({ compact = false, className }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm dark:bg-brand-600">
        <Compass className="h-5 w-5" aria-hidden="true" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-tight">
          <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Traveler Helper
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Platform
          </span>
        </span>
      )}
      <span className="sr-only">{config.appName}</span>
    </span>
  );
}
