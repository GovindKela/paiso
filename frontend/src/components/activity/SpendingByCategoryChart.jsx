import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { useTheme } from '../../theme/theme.js'
import { formatMoney } from '../../utils/format.js'
import { categoryInfo, OTHER_COLOR } from '../transactions/categories.js'

const MAX_SLICES = 6 // top 5 categories + "Other" (dataviz: a pie past ~6 parts stops reading)

/** Top 5 categories by amount, the rest folded into one "Other" slice (category: null, not filterable). */
function toSlices(spendingByCategory, total, dark) {
  const named = spendingByCategory.length > MAX_SLICES ? spendingByCategory.slice(0, MAX_SLICES - 1) : spendingByCategory
  const rest = spendingByCategory.slice(named.length)
  const slices = named.map(({ category, amount }) => {
    const info = categoryInfo(category)
    return { category, label: info.label, fill: dark ? info.darkColor : info.color, amount: Number(amount) }
  })
  if (rest.length > 0) {
    const label = rest.length === 1 ? categoryInfo(rest[0].category).label : `Other (${rest.length})`
    slices.push({ category: rest.length === 1 ? rest[0].category : null, label, fill: OTHER_COLOR, amount: rest.reduce((sum, r) => sum + Number(r.amount), 0) })
  }
  return slices.map((s) => ({ ...s, share: total > 0 ? s.amount / total : 0 }))
}

function percent(share) {
  return `${Math.round(share * 100)}%`
}

function SliceTooltip({ active, payload, currency }) {
  if (!active || !payload?.length) return null
  const slice = payload[0].payload
  return (
    <div className="rounded-lg border border-ink/10 bg-surface px-3 py-2 text-sm shadow-sm">
      <p className="font-semibold text-ink">{slice.label}</p>
      <p className="text-muted">
        {formatMoney(String(slice.amount), currency)} · {percent(slice.share)}
      </p>
    </div>
  )
}

/**
 * Pie of money out by category, with a legend that lists every slice's amount and share (so colour
 * never carries meaning alone). Clicking a slice or legend row filters the transaction list.
 */
export default function SpendingByCategoryChart({ spendingByCategory, totalSpent, currency, selectedCategory, onSelectCategory }) {
  const { resolved } = useTheme()
  const dark = resolved === 'dark'
  const total = Number(totalSpent)
  const slices = toSlices(spendingByCategory, total, dark)

  if (slices.length === 0) {
    return <p className="py-10 text-center text-base text-muted">No spending in this range.</p>
  }

  const toggle = (category) => category && onSelectCategory(selectedCategory === category ? null : category)
  const dimmed = (slice) => selectedCategory && slice.category !== selectedCategory

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="size-44 shrink-0" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices.map((s) => ({ ...s, fillOpacity: dimmed(s) ? 0.3 : 1 }))}
              dataKey="amount"
              nameKey="label"
              outerRadius="100%"
              stroke={dark ? '#172019' : '#ffffff'} // 2px gap in the card's surface colour
              strokeWidth={2}
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
              onClick={(_, index) => toggle(slices[index].category)}
              className="cursor-pointer outline-none"
            />
            <Tooltip content={<SliceTooltip currency={currency} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="w-full min-w-0 flex-1 space-y-1" aria-label="Spending by category">
        {slices.map((s) => {
          const selectable = Boolean(s.category)
          const selected = selectedCategory === s.category && selectable
          const content = (
            <>
              <span className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: s.fill, opacity: dimmed(s) ? 0.3 : 1 }} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-left font-semibold text-ink">{s.label}</span>
              <span className="text-muted tabular-nums">{percent(s.share)}</span>
              <span className="text-right font-semibold text-ink tabular-nums">{formatMoney(String(s.amount), currency)}</span>
            </>
          )
          return (
            <li key={s.label}>
              {selectable ? (
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggle(s.category)}
                  className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-base focus-visible:outline-3 focus-visible:outline-gold-400 ${selected ? 'bg-brand-50' : 'hover:bg-paper'}`}
                >
                  {content}
                </button>
              ) : (
                <div className="flex items-center gap-3 px-2 py-2 text-base">{content}</div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
