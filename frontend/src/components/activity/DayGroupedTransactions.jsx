import { formatDayHeading, toISODate } from '../../utils/dates.js'
import { formatMoney } from '../../utils/format.js'
import TransactionRow from '../transactions/TransactionRow.jsx'

/** Groups already-sorted (newest first) transactions by local calendar day. */
function groupByDay(items) {
  const groups = []
  for (const t of items) {
    const date = toISODate(new Date(t.occurredAt))
    const last = groups.at(-1)
    if (last?.date === date) last.items.push(t)
    else groups.push({ date, items: [t] })
  }
  return groups
}

/** Day's net (in minus out), formatted with an explicit sign. Uses cents to avoid float drift. */
function dayNet(total, currency) {
  if (!total) return null
  const cents = Math.round(Number(total.received) * 100) - Math.round(Number(total.spent) * 100)
  return formatMoney(String(Math.abs(cents) / 100), currency, { sign: cents >= 0 ? '+' : '-' })
}

export default function DayGroupedTransactions({ items, dayTotals, currency }) {
  const totalsByDate = new Map(dayTotals.map((d) => [d.date, d]))

  return (
    <div className="space-y-6">
      {groupByDay(items).map((group) => {
        const net = dayNet(totalsByDate.get(group.date), currency)
        const headingId = `day-${group.date}`
        return (
          <section key={group.date} aria-labelledby={headingId}>
            <div className="flex items-baseline justify-between border-b border-ink/10 pb-2">
              <h3 id={headingId} className="text-base font-bold text-ink">
                {formatDayHeading(group.date)}
              </h3>
              {net && (
                <span className="text-sm font-semibold text-muted tabular-nums">
                  <span className="sr-only">Net for the day: </span>
                  {net}
                </span>
              )}
            </div>
            <ul className="divide-y divide-ink/10">
              {group.items.map((t) => (
                <TransactionRow key={t.id} transaction={t} currency={currency} />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
