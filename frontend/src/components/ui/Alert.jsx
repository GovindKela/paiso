const STYLES = {
  error: 'border-danger/30 bg-danger-bg text-danger',
  success: 'border-success/30 bg-success-bg text-success',
}

/** Announced to screen readers: errors interrupt (alert), success is polite (status). */
export default function Alert({ variant = 'error', children }) {
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`rounded-lg border px-4 py-3 text-base font-medium ${STYLES[variant]}`}
    >
      {children}
    </div>
  )
}
