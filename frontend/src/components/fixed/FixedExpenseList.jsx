import { useState } from 'react'
import { useAuth } from '../../auth/authContext.js'
import { useTransactionEditor } from '../../transactions/transactionEditor.js'
import { formatMoney } from '../../utils/format.js'
import FixedCategoryIcon from './FixedCategoryIcon.jsx'
import FixedExpenseFormDialog from './FixedExpenseFormDialog.jsx'
import { dueLabel, fixedCategoryInfo } from './fixedExpenseOptions.js'

const smallButton =
  'shrink-0 rounded-lg border border-ink/15 px-3 py-1.5 text-sm font-semibold text-accent hover:border-brand-600 focus-visible:outline-3 focus-visible:outline-gold-400'

/**
 * Fixed monthly expenses with this month's Paid / Due status. "Mark paid" opens the transaction form
 * prefilled and linked, so the payment isn't counted twice. Used on Home and in Profile.
 */
export default function FixedExpenseList({ expenses, currency, onChanged, showPayActions = true }) {
  const { user } = useAuth()
  const { openAdd } = useTransactionEditor()
  const [dialog, setDialog] = useState(null) // null | { expense: null } (add) | { expense } (edit)
  const [today] = useState(() => new Date())

  function markPaid(expense) {
    openAdd({
      title: expense.name,
      amount: expense.amount,
      category: fixedCategoryInfo(expense.category).transactionCategory,
      fixedExpenseId: expense.id,
    })
  }

  return (
    <div>
      {expenses.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink/20 px-4 py-6 text-center text-base text-muted">
          Add rent, bills, EMIs or fees that come every month. Paiso sets them aside before working out what’s safe to spend.
        </p>
      ) : (
        <ul className="divide-y divide-ink/10">
          {expenses.map((e) => (
            <li key={e.id} className="flex items-center gap-3 py-3">
              <button
                type="button"
                onClick={() => setDialog({ expense: e })}
                aria-label={`Edit ${e.name}`}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-gold-400"
              >
                <FixedCategoryIcon category={e.category} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold text-ink">{e.name}</span>
                  {(e.paidThisMonth || e.dueDate) && (
                    <span className={`block text-sm ${e.paidThisMonth ? 'text-success' : 'text-muted'}`}>
                      {e.paidThisMonth ? `Paid ${formatMoney(e.paidAmount, currency)} this month` : dueLabel(e, today)}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-base font-bold text-ink tabular-nums">{formatMoney(e.amount, currency)}</span>
              </button>
              {showPayActions && !e.paidThisMonth && (
                <button type="button" onClick={() => markPaid(e)} className={smallButton}>Mark paid</button>
              )}
              {showPayActions && e.paidThisMonth && (
                <span className="shrink-0 rounded-full bg-success-bg px-2.5 py-1 text-xs font-semibold text-success">Paid ✓</span>
              )}
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => setDialog({ expense: null })}
        className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-base font-semibold text-accent hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-gold-400"
      >
        <span aria-hidden="true">+</span> Add fixed expense
      </button>

      {dialog && (
        <FixedExpenseFormDialog
          expense={dialog.expense}
          ageGroup={user?.ageGroup}
          onClose={() => setDialog(null)}
          onChanged={() => {
            setDialog(null)
            onChanged()
          }}
        />
      )}
    </div>
  )
}
