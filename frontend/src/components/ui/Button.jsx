export default function Button({ loading = false, loadingText, children, disabled, className = '', ...props }) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`flex h-13 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 text-lg font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400 disabled:cursor-not-allowed disabled:opacity-70 ${className}`}
    >
      {loading && (
        <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
      )}
      {loading ? (loadingText ?? children) : children}
    </button>
  )
}
