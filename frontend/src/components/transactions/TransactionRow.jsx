import { useTransactionEditor } from '../../transactions/transactionEditor.js'
import { formatMoney, formatTime } from '../../utils/format.js'
import CategoryIcon from './CategoryIcon.jsx'
import { categoryLabel } from './categories.js'
import { PAYMENT_METHODS } from './quickPicks.js'

const PAYMENT_METHOD_LABELS = Object.fromEntries(PAYMENT_METHODS.map((m) => [m.value, m.label]))

/** One transaction line, shared by Home and Activity. The user's own entries open the edit form. */
export default function TransactionRow({ transaction, currency }) {
  const { openEdit } = useTransactionEditor()
  const isCredit = transaction.direction === 'CREDIT'
  const isManual = transaction.source === 'MANUAL'
  const isSms = transaction.source === 'SMS'
  const editable = isManual || isSms
  const amountText = formatMoney(transaction.amount, currency, { sign: isCredit ? '+' : '-' })

  const content = (
    <>
      <CategoryIcon category={transaction.category} />
      <div className="min-w-0 flex-1 text-left">
        <p className="flex items-center gap-2 text-lg font-semibold text-ink">
          <span className="truncate">{transaction.title}</span>
          {isManual && <span className="shrink-0 rounded-full bg-gold-300/30 px-2 py-0.5 text-xs font-semibold text-ink">Added by you</span>}
          {isSms && (
            <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-accent">
              From SMS{transaction.bank ? ` · ${transaction.bank}${transaction.accountLast4 ? ` ••${transaction.accountLast4}` : ''}` : ''}
            </span>
          )}
        </p>
        <p className="text-sm text-muted">
          {categoryLabel(transaction.category)} · {PAYMENT_METHOD_LABELS[transaction.paymentMethod] ?? transaction.paymentMethod} ·{' '}
          <time dateTime={transaction.occurredAt}>{formatTime(transaction.occurredAt)}</time>
        </p>
        {transaction.note && <p className="truncate text-sm text-muted italic">{transaction.note}</p>}
      </div>
      <p className={`shrink-0 text-lg font-bold tabular-nums ${isCredit ? 'text-success' : 'text-ink'}`}>
        <span className="sr-only">{isCredit ? 'Received ' : 'Spent '}</span>
        {amountText}
      </p>
    </>
  )

  return (
    <li>
      {editable ? (
        <button
          type="button"
          onClick={() => openEdit(transaction)}
          aria-label={`Edit ${transaction.title}, ${amountText}`}
          className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-4 rounded-lg px-2 py-4 hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-gold-400"
        >
          {content}
        </button>
      ) : (
        <div className="flex items-center gap-4 py-4">{content}</div>
      )}
    </li>
  )
}
