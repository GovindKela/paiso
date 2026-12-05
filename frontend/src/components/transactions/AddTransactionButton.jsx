import { useTransactionEditor } from '../../transactions/transactionEditor.js'

export default function AddTransactionButton({ compact = false }) {
  const { openAdd } = useTransactionEditor()
  return (
    <button
      type="button"
      onClick={openAdd}
      className={`inline-flex items-center gap-1.5 rounded-lg bg-brand-700 font-semibold text-white hover:bg-brand-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400 ${
        compact ? 'h-10 px-3 text-sm' : 'h-11 px-4 text-base'
      }`}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
      Add transaction
    </button>
  )
}
