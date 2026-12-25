import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const VARIANT_STYLES = {
  primary:
    'bg-brand-700 text-white hover:bg-brand-800 active:bg-brand-900 border border-transparent shadow-sm dark:bg-brand-600 dark:hover:bg-brand-500 dark:active:bg-brand-700',
  secondary:
    'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 active:bg-slate-100 shadow-xs dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700 dark:active:bg-slate-600',
  ghost:
    'bg-transparent text-slate-700 border border-transparent hover:bg-slate-100 active:bg-slate-200 dark:text-slate-200 dark:hover:bg-slate-800 dark:active:bg-slate-700',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 border border-transparent shadow-sm dark:bg-rose-600 dark:hover:bg-rose-500',
};

const SIZE_STYLES = {
  sm: 'h-9 px-3.5 text-sm rounded-lg',
  md: 'h-10 px-4 text-sm rounded-lg',
  lg: 'h-12 px-6 text-base rounded-xl',
};

export const Button = forwardRef(function Button(
  {
    as: Component = 'button',
    variant = 'primary',
    size = 'md',
    isLoading = false,
    disabled = false,
    className,
    children,
    type = 'button',
    ...props
  },
  ref
) {
  const isButtonElement = Component === 'button';

  return (
    <Component
      ref={ref}
      type={isButtonElement ? type : undefined}
      disabled={isButtonElement ? disabled || isLoading : undefined}
      aria-busy={isLoading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 select-none cursor-pointer',
        'disabled:cursor-not-allowed disabled:opacity-60',
        VARIANT_STYLES[variant] || VARIANT_STYLES.primary,
        SIZE_STYLES[size] || SIZE_STYLES.md,
        className
      )}
      {...props}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </Component>
  );
});
