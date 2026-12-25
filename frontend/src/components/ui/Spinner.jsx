import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const SIZE_CLASSES = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
};

export function Spinner({ size = 'md', label = 'Loading…', className }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'inline-flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300',
        className
      )}
    >
      <Loader2
        className={cn(
          'animate-spin text-brand-700 dark:text-brand-400',
          SIZE_CLASSES[size] || SIZE_CLASSES.md
        )}
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}
