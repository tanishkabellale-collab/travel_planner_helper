/**
 * Minimal conditional className utility.
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
