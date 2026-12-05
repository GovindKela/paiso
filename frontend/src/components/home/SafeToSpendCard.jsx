import { useState } from 'react'
import { updateSafeToSpendPeriod } from '../../api/profileApi.js'
import { formatMoney } from '../../utils/format.js'
import TotalsTiles from '../transactions/TotalsTiles.jsx'
import { PERIOD_LABELS } from './periods.js'
import SafeToSpendMeter from './SafeToSpendMeter.jsx'

const PERIODS = ['MONTH', 'WEEK', 'DAY']
const KEY = { MONTH: 'month', WEEK: 'week', DAY: 'day' }

function Line({ label, value, strong, minus, currency }) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <dt className={strong ? 'font-semibold text-ink' : 'text-muted'}>{label}</dt>
      <dd className={`whitespace-nowrap tabular-nums ${strong ? 'font-bold text-ink' : 'text-ink'}`}>
        {minus && Number(value) > 0 ? '−' : ''}{formatMoney(value, currency)}
      </dd>
    </div>
  )
}

/**
 * Safe to spend with a Monthly / Weekly / Daily switch (Monthly by default). All three figures come
 * from the server at once, so switching is instant; the choice is saved to the account in the background.
 */
export default function SafeToSpendCard({ safeToSpend, today, currency }) {
  const [period, setPeriod] = useState(safeToSpend.preferredPeriod ?? 'MONTH')
  const [showInfo, setShowInfo] = useState(false)
  const figures = safeToSpend[KEY[period]]
  const b = safeToSpend.breakdown

  function choose(next) {
    setPeriod(next)
    updateSafeToSpendPeriod(next).catch(() => {}) // a missed save only means the old default next visit
  }

  return (
    <section aria-label="Safe to spend" className="space-y-5 rounded-2xl border border-ink/10 bg-surface px-5 pt-5 pb-5">
      <div role="group" aria-label="Show safe to spend for" className="mx-auto grid max-w-xs grid-cols-3 gap-1 rounded-xl bg-paper p-1">
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={period === p}
            onClick={() => choose(p)}
            className={`h-10 rounded-lg text-sm font-semibold focus-visible:outline-3 focus-visible:outline-gold-400 ${
              period === p ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            {PERIOD_LABELS[p].tab}
          </button>
        ))}
      </div>

      <div className="mx-auto -mt-3 flex max-w-xs justify-end">
        <button
          type="button"
          onClick={() => setShowInfo((v) => !v)}
          aria-expanded={showInfo}
          aria-controls="safe-to-spend-info"
          aria-label="How is this worked out?"
          title="How is this worked out?"
          className={`flex size-8 items-center justify-center rounded-full focus-visible:outline-3 focus-visible:outline-gold-400 ${showInfo ? 'bg-brand-50 text-accent' : 'text-muted hover:bg-brand-50 hover:text-accent'}`}
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01" />
          </svg>
        </button>
      </div>

      <SafeToSpendMeter amount={figures.amount} limit={figures.limit} currency={currency} period={period} />

      {showInfo && (
        <section id="safe-to-spend-info" aria-labelledby="safe-to-spend-info-heading" className="rounded-xl border border-ink/10 px-4 py-3">
          <h3 id="safe-to-spend-info-heading" className="text-sm font-semibold text-accent">How is this worked out?</h3>
          <dl className="mt-2 text-sm">
            <Line currency={currency} label="Monthly income" value={b.income} />
            <Line currency={currency} label="Fixed expenses" value={b.fixedExpenses} minus />
            <Line currency={currency} label="Saving for goals" value={b.goalSavings} minus />
            <Line currency={currency} label="To spend this month" value={b.spendable} strong />
            <Line currency={currency} label="Spent so far" value={b.spent} minus />
            <Line currency={currency} label="Left this month" value={safeToSpend.month.amount} strong />
          </dl>
          <p className="mt-2 text-xs text-muted">
            Weekly and daily split what’s left over the {b.daysLeft} day{b.daysLeft > 1 ? 's' : ''} left this month.
          </p>
        </section>
      )}

      <TotalsTiles spent={today.spent} received={today.received} currency={currency} />
    </section>
  )
}
