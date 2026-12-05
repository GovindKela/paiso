import { useEffect, useState } from 'react'
import { confirmReviewItem, discardReviewItem, getReviewItems, mergeReviewItem } from '../../api/importsApi.js'
import { useTransactionEditor } from '../../transactions/transactionEditor.js'
import { formatMoney, formatTime } from '../../utils/format.js'
import { formatShortDate, toISODate } from '../../utils/dates.js'
import Alert from '../ui/Alert.jsx'

function ReviewButton({ kind, label, onClick, disabled }) {
  const yes = kind === 'yes'
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={yes ? 'Looks right' : 'Not a transaction'}
      className={`flex size-9 items-center justify-center rounded-full focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400 disabled:opacity-50 ${
        yes ? 'bg-brand-700 text-white hover:bg-brand-800' : 'border border-danger text-danger hover:bg-danger-bg'
      }`}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={yes ? 'M5 12l5 5 9-10' : 'M6 6l12 12M18 6 6 18'} />
      </svg>
    </button>
  )
}

function when(iso) {
  return `${formatShortDate(toISODate(new Date(iso)))}, ${formatTime(iso)}`
}

/**
 * Imported SMS transactions waiting for a decision. Hidden when there's nothing to review.
 * Unsure parses: "Looks right" / "Not a transaction". Possible duplicates: "Keep both" / "Same as mine".
 */
export default function ReviewInbox({ currency }) {
  const { changeVersion, notifyChanged } = useTransactionEditor()
  const [items, setItems] = useState([])
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getReviewItems()
      .then((list) => active && setItems(list))
      .catch(() => {}) // the inbox is optional; Home still works without it
    return () => {
      active = false
    }
  }, [changeVersion])

  if (items.length === 0) return null

  async function act(id, fn) {
    setBusyId(id)
    setError('')
    try {
      await fn(id)
      setItems((list) => list.filter((i) => i.transaction.id !== id))
      notifyChanged() // totals and lists elsewhere change once an item is resolved
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section aria-labelledby="review-heading" className="rounded-2xl border border-gold-400/60 bg-surface p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="review-heading" className="text-lg font-bold text-ink">Need review</h2>
        <span className="text-sm text-muted">{items.length} to review</span>
      </div>
      {error && <div className="mt-3"><Alert>{error}</Alert></div>}
      <ul className="mt-2 divide-y divide-ink/10">
        {items.map(({ transaction: t, duplicateOf: d }) => {
          const isCredit = t.direction === 'CREDIT'
          const busy = busyId === t.id
          const dup = t.reviewStatus === 'POSSIBLE_DUPLICATE'
          return (
            <li key={t.id} className="py-3">
              <div className="flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-ink">{t.title}</p>
                  <p className="text-sm text-muted">
                    {when(t.occurredAt)}{t.bank ? ` · ${t.bank}${t.accountLast4 ? ` ••${t.accountLast4}` : ''}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <p className={`text-base font-bold tabular-nums ${isCredit ? 'text-success' : 'text-ink'}`}>
                    {formatMoney(t.amount, currency, { sign: isCredit ? '+' : '-' })}
                  </p>
                  {/* ✓ counts it (for a possible duplicate: keep both); ✕ drops it (for a duplicate: keep only your entry). */}
                  <ReviewButton kind="yes" disabled={busy} label={dup ? `Keep both: ${t.title}` : `Looks right: ${t.title}`} onClick={() => act(t.id, confirmReviewItem)} />
                  <ReviewButton kind="no" disabled={busy} label={dup ? `Same as my entry, remove this copy: ${t.title}` : `Not a transaction: ${t.title}`} onClick={() => act(t.id, dup ? mergeReviewItem : discardReviewItem)} />
                </div>
              </div>
              {dup && d && (
                <p className="mt-1 text-sm text-warning">Looks like “{d.title}” you added ({when(d.occurredAt)}).</p>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
