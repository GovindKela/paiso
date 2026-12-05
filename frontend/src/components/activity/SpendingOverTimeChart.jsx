import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatBucket } from '../../utils/dates.js'
import { useTheme } from '../../theme/theme.js'
import { formatMoney } from '../../utils/format.js'

// Single series, so one hue and no legend. Each mode's bar colour is validated (dataviz) for chroma
// and 3:1 contrast against that mode's card surface (#ffffff / #172019).
const CHART_COLORS = {
  light: { bar: '#0d8a6a', grid: '#e7e7e7', axis: '#c2c2c2', tick: '#666666', cursor: '#eef7f4' },
  dark: { bar: '#2fb08e', grid: '#2c3631', axis: '#46524c', tick: '#9aa8a2', cursor: '#16302a' },
}

const GRANULARITY_TEXT = { DAY: 'per day', WEEK: 'per week', MONTH: 'per month' }

function compactMoney(value, currency) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 }).format(value)
}

function BucketTooltip({ active, payload, currency }) {
  if (!active || !payload?.length) return null
  const bucket = payload[0].payload
  return (
    <div className="rounded-lg border border-ink/10 bg-surface px-3 py-2 text-sm shadow-sm">
      <p className="font-semibold text-ink">{bucket.label}</p>
      <p className="text-muted">Spent {formatMoney(String(bucket.amount), currency)}</p>
    </div>
  )
}

/** Bars of money out over the range; one bar per day, week or month as the server chose. */
export default function SpendingOverTimeChart({ spendingOverTime, currency }) {
  const colors = CHART_COLORS[useTheme().resolved]
  const { granularity, buckets } = spendingOverTime
  const data = buckets.map((b) => ({ label: formatBucket(b.start, b.end, granularity), amount: Number(b.amount) }))

  return (
    <figure className="relative">
      <figcaption className="mb-3 text-sm text-muted">Money out {GRANULARITY_TEXT[granularity]}</figcaption>
      <div className="h-64 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 28, bottom: 0, left: 4 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke={colors.grid} />
            <XAxis dataKey="label" tick={{ fill: colors.tick, fontSize: 12 }} tickLine={false} axisLine={{ stroke: colors.axis }} minTickGap={16} />
            <YAxis tick={{ fill: colors.tick, fontSize: 12 }} tickLine={false} axisLine={false} width={56} tickFormatter={(v) => compactMoney(v, currency)} />
            <Tooltip content={<BucketTooltip currency={currency} />} cursor={{ fill: colors.cursor }} />
            <Bar dataKey="amount" fill={colors.bar} radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* Table view of the same data for screen readers (the SVG is hidden from them). The wrapper
          carries sr-only because tables ignore the height/overflow clipping it relies on. */}
      <div className="sr-only">
        <table>
          <caption>Money out {GRANULARITY_TEXT[granularity]}</caption>
          <thead>
            <tr>
              <th scope="col">Period</th>
              <th scope="col">Spent</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label}>
                <td>{d.label}</td>
                <td>{formatMoney(String(d.amount), currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}
