import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg'
import { categoryInfo, OTHER_COLOR } from '../data/categories'
import { makeStyles, useTheme } from '../theme'
import { formatBucket } from '../utils/dates'
import { compactMoney, formatMoney } from '../utils/format'

const MAX_SLICES = 6 // top 5 categories + "Other", as on the website

/** Top 5 categories by amount, the rest folded into one "Other" slice (category: null, not filterable). */
export function toSlices(spendingByCategory, total, dark) {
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
  return slices.map((sl) => ({ ...sl, share: total > 0 ? sl.amount / total : 0 }))
}

const percent = (share) => `${Math.round(share * 100)}%`

function slicePath(cx, cy, r, start, end) {
  const point = (a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)] // 0 = 12 o'clock, clockwise
  const [x1, y1] = point(start)
  const [x2, y2] = point(end)
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${end - start > Math.PI ? 1 : 0} 1 ${x2} ${y2} Z`
}

/** Pie of money out by category plus a legend with amount and share; tapping either filters the list. */
export function SpendingByCategoryChart({ spendingByCategory, totalSpent, selectedCategory, onSelectCategory }) {
  const s = useStyles()
  const { c, resolved } = useTheme()
  const slices = toSlices(spendingByCategory, Number(totalSpent), resolved === 'dark')
  if (slices.length === 0) return <Text style={s.emptyText}>No spending in this range.</Text>

  const toggle = (category) => category && onSelectCategory(selectedCategory === category ? null : category)
  const dimmed = (sl) => selectedCategory && sl.category !== selectedCategory
  const size = 176
  const r = size / 2 - 1
  let angle = 0

  return (
    <View style={s.pieWrap}>
      <Svg width={size} height={size} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {slices.length === 1 ? (
          <Circle cx={size / 2} cy={size / 2} r={r} fill={slices[0].fill} onPress={() => toggle(slices[0].category)} />
        ) : (
          slices.map((sl) => {
            const start = angle
            angle += sl.share * 2 * Math.PI
            return (
              <Path
                key={sl.label}
                d={slicePath(size / 2, size / 2, r, start, angle)}
                fill={sl.fill}
                fillOpacity={dimmed(sl) ? 0.3 : 1}
                stroke={c.surface}
                strokeWidth={2}
                onPress={() => toggle(sl.category)}
              />
            )
          })
        )}
      </Svg>
      <View style={s.legend}>
        {slices.map((sl) => {
          const selectable = Boolean(sl.category)
          const selected = selectable && selectedCategory === sl.category
          const content = (
            <>
              <View style={[s.swatch, { backgroundColor: sl.fill, opacity: dimmed(sl) ? 0.3 : 1 }]} />
              <Text style={s.legendLabel} numberOfLines={1}>{sl.label}</Text>
              <Text style={s.legendShare}>{percent(sl.share)}</Text>
              <Text style={s.legendAmount}>{formatMoney(String(sl.amount))}</Text>
            </>
          )
          return selectable ? (
            <Pressable
              key={sl.label}
              onPress={() => toggle(sl.category)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${sl.label}, ${percent(sl.share)}, ${formatMoney(String(sl.amount))}`}
              style={[s.legendRow, selected && s.legendRowOn]}
            >
              {content}
            </Pressable>
          ) : (
            <View key={sl.label} style={s.legendRow}>{content}</View>
          )
        })}
      </View>
    </View>
  )
}

const GRANULARITY_TEXT = { DAY: 'per day', WEEK: 'per week', MONTH: 'per month' }

function niceMax(max) {
  if (max <= 0) return 100
  const pow = 10 ** Math.floor(Math.log10(max))
  const step = [1, 2, 2.5, 5, 10].find((m) => m * pow >= max / 4) * pow
  return step * 4
}

/** Bars of money out over the range (one per day, week or month, as the server chose). Tap a bar for its value. */
export function SpendingOverTimeChart({ spendingOverTime }) {
  const s = useStyles()
  const { c } = useTheme()
  const [width, setWidth] = useState(0)
  const [selected, setSelected] = useState(null)
  const { granularity, buckets } = spendingOverTime
  const data = buckets.map((b) => ({ label: formatBucket(b.start, b.end, granularity), amount: Number(b.amount) }))

  const height = 240
  const left = 52
  const bottom = 24
  const top = 8
  const plotW = Math.max(0, width - left - 8)
  const plotH = height - top - bottom
  const max = niceMax(Math.max(0, ...data.map((d) => d.amount)))
  const slot = data.length ? plotW / data.length : 0
  const barW = Math.max(2, Math.min(40, slot - 2))
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(1, Math.floor(plotW / 60))))
  const shown = selected !== null ? data[selected] : null

  return (
    <View>
      {/* Fixed-height line for the tapped bar's value, so the chart doesn't jump when it appears. */}
      <Text style={s.tooltip} accessibilityLiveRegion="polite" accessibilityLabel={`Money out ${GRANULARITY_TEXT[granularity]}`}>
        {shown ? `${shown.label} · Spent ${formatMoney(String(shown.amount))}` : ''}
      </Text>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
        {width > 0 && (
          <Svg width={width} height={height}>
            {[0, 1, 2, 3, 4].map((i) => {
              const y = top + plotH - (plotH * i) / 4
              return (
                <G key={i}>
                  <Line x1={left} x2={width - 8} y1={y} y2={y} stroke={i === 0 ? c.axis : c.grid} strokeWidth={1} />
                  <SvgText x={left - 6} y={y + 4} fontSize={12} fill={c.tick} textAnchor="end">{compactMoney((max * i) / 4)}</SvgText>
                </G>
              )
            })}
            {data.map((d, i) => {
              const h = (d.amount / max) * plotH
              const x = left + i * slot + (slot - barW) / 2
              return (
                <G key={d.label + i}>
                  {selected === i ? <Rect x={left + i * slot} y={top} width={slot} height={plotH} fill={c.brand50} /> : null}
                  {h > 0 ? <Path d={roundedTop(x, top + plotH - h, barW, h, Math.min(4, barW / 2))} fill={c.bar} /> : null}
                  <Rect x={left + i * slot} y={top} width={slot} height={plotH + bottom} fill="transparent" onPress={() => setSelected(selected === i ? null : i)} />
                  {i % labelEvery === 0 ? (
                    <SvgText x={left + i * slot + slot / 2} y={height - 6} fontSize={12} fill={c.tick} textAnchor="middle">{d.label}</SvgText>
                  ) : null}
                </G>
              )
            })}
          </Svg>
        )}
      </View>
    </View>
  )
}

function roundedTop(x, y, w, h, r) {
  const rr = Math.min(r, h)
  return `M ${x} ${y + h} V ${y + rr} Q ${x} ${y} ${x + rr} ${y} H ${x + w - rr} Q ${x + w} ${y} ${x + w} ${y + rr} V ${y + h} Z`
}

const useStyles = makeStyles((c) => ({
  emptyText: { paddingVertical: 40, textAlign: 'center', fontSize: 16, color: c.muted },
  pieWrap: { alignItems: 'center', gap: 24 },
  legend: { alignSelf: 'stretch', gap: 4 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, paddingVertical: 8, borderRadius: 8 },
  legendRowOn: { backgroundColor: c.brand50 },
  swatch: { width: 12, height: 12, borderRadius: 2 },
  legendLabel: { flex: 1, fontSize: 16, fontWeight: '600', color: c.ink },
  legendShare: { fontSize: 16, color: c.muted },
  legendAmount: { fontSize: 16, fontWeight: '600', color: c.ink, textAlign: 'right' },
  tooltip: { marginTop: 8, marginBottom: 8, minHeight: 20, fontSize: 14, fontWeight: '600', color: c.ink },
}))
