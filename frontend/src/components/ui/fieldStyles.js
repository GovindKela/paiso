/** Shared input look so phone, password and future fields match. */
export const inputBase =
  'h-13 rounded-lg border bg-surface px-4 text-lg text-ink placeholder:text-muted/70 transition-colors focus:outline-none focus:ring-3 focus:ring-brand-600/25'

export function inputBorder(hasError) {
  return hasError ? 'border-danger focus:border-danger' : 'border-ink/20 focus:border-brand-600'
}

export const labelBase = 'mb-2 block text-base font-semibold text-ink'
