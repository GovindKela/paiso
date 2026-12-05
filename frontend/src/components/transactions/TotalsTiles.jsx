import { formatMoney } from '../../utils/format.js'

/** Two stat tiles: money out and money in. Labels default to today's wording (Home). */
export default function TotalsTiles({ spent, received, currency, spentLabel = 'Spent today', receivedLabel = 'Received today' }) {
  return (
    <dl className="grid grid-cols-2 gap-3">
      <div className="rounded-xl border border-ink/10 bg-surface px-4 py-3">
        <dt className="text-sm font-semibold text-muted">{spentLabel}</dt>
        <dd className="mt-1 text-xl font-bold text-ink">{formatMoney(spent, currency)}</dd>
      </div>
      <div className="rounded-xl border border-ink/10 bg-surface px-4 py-3">
        <dt className="text-sm font-semibold text-muted">{receivedLabel}</dt>
        <dd className="mt-1 text-xl font-bold text-success">{formatMoney(received, currency)}</dd>
      </div>
    </dl>
  )
}
