export default function Spinner({ label = 'Loading' }) {
  return (
    <span role="status" className="inline-flex items-center gap-3 text-muted">
      <span className="size-6 animate-spin rounded-full border-3 border-brand-100 border-t-brand-700" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  )
}
