import { Link } from 'react-router'
import { formatMoney } from '../../utils/format.js'

function Row({ label, value, strong }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-base text-muted">{label}</dt>
      <dd className={`whitespace-nowrap text-base tabular-nums ${strong ? 'font-bold text-ink' : 'font-semibold text-ink'}`}>{value}</dd>
    </div>
  )
}

const STATUS = {
  ON_TRACK: { label: 'On track', className: 'bg-success-bg text-success', icon: 'M5 12l5 5 9-10' },
  AT_RISK: { label: 'At risk', className: 'bg-warning/10 text-warning', icon: 'M12 4l9 16H3l9-16zM12 10v4M12 17h.01' },
}

/** The monthly plan: income − usual spending = surplus, compared with what goals need. */
export default function GoalsSummary({ summary, currency }) {
  const status = STATUS[summary.status]
  const leftOver = Number(summary.monthlySurplus) - Number(summary.monthlyGoalSavings)

  return (
    <section aria-labelledby="plan-heading" className="rounded-2xl border border-ink/10 bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="plan-heading" className="text-lg font-bold text-ink">Your monthly plan</h2>
        {status && (
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${status.className}`}>
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={status.icon} />
            </svg>
            {status.label}
          </span>
        )}
      </div>

      <dl className="mt-3 divide-y divide-ink/10">
        <Row label="Monthly income" value={summary.monthlyIncome === null ? 'Not set' : formatMoney(summary.monthlyIncome, currency)} />
        <Row label="Usual spending (3-month average)" value={`${Number(summary.averageMonthlySpending) > 0 ? '−' : ''}${formatMoney(summary.averageMonthlySpending, currency)}`} />
        <Row label="You can save each month" value={formatMoney(summary.monthlySurplus, currency)} strong />
        <Row label="Your goals need each month" value={formatMoney(summary.monthlyGoalSavings, currency)} strong />
      </dl>

      <p className="mt-3 text-base text-muted">
        {summary.status === 'ON_TRACK' && <>Your goals fit your budget, with {formatMoney(String(leftOver), currency)} a month to spare.</>}
        {summary.status === 'AT_RISK' && (
          <>
            Your goals need <span className="font-semibold text-warning">{formatMoney(summary.shortfall, currency)}</span> more each month than you usually save.
            Try a later deadline or a smaller target.
          </>
        )}
        {summary.status === 'NO_GOALS' && <>Set a goal to see how it fits into your month.</>}
        {summary.monthlyIncome === null && (
          <span className="mt-2 block">
            <Link to="/profile#money" className="font-semibold text-accent underline underline-offset-4">Add your monthly income</Link> to see what you can save.
          </span>
        )}
      </p>
    </section>
  )
}
