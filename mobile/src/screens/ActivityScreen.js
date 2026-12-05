import { useFocusEffect } from '@react-navigation/native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { api, withTz } from '../api/client'
import { SpendingByCategoryChart, SpendingOverTimeChart } from '../components/charts'
import { DateField } from '../components/DateField'
import { TotalsTiles } from '../components/home'
import { AppHeader } from '../components/layout'
import TransactionRow from '../components/TransactionRow'
import { AddIconButton, Alert, Button, Card, H1, Screen, SelectField, Spinner } from '../components/ui'
import { categoryLabel } from '../data/categories'
import { makeStyles } from '../theme'
import { useTransactionEditor } from '../transactions/TransactionEditor'
import { datePresets, formatDayHeading, formatRange, toISODate, validateRange } from '../utils/dates'
import { formatMoney } from '../utils/format'

const PAGE_SIZE = 50

function activityPath({ from, to, category, page = 0 }) {
  return withTz(`/api/v1/activity?from=${from}&to=${to}&page=${page}&size=${PAGE_SIZE}${category ? `&category=${category}` : ''}`)
}

export default function ActivityScreen() {
  const s = useStyles()
  const { changeVersion, openAdd } = useTransactionEditor()
  const [range, setRange] = useState(() => {
    const m = datePresets()[0]
    return { from: m.from, to: m.to }
  })
  const [category, setCategory] = useState(null)
  const [activity, setActivity] = useState(null)
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)
  const requestId = useRef(0) // drops responses for a range/filter the user already moved away from

  const load = useCallback(() => {
    const id = ++requestId.current
    api(activityPath({ ...range, category }))
      .then((data) => {
        if (id !== requestId.current) return
        setActivity(data)
        setItems(data.transactions.items)
        setError('')
      })
      .catch((e) => id === requestId.current && e.status !== 401 && setError(e.message))
  }, [range, category])

  useEffect(load, [load, changeVersion])
  useFocusEffect(load)

  async function loadMore() {
    const id = requestId.current
    setLoadingMore(true)
    try {
      const data = await api(activityPath({ ...range, category, page: activity.transactions.page + 1 }))
      if (id !== requestId.current) return
      setActivity(data)
      setItems((prev) => [...prev, ...data.transactions.items])
    } catch (e) {
      if (id === requestId.current) setError(e.message)
    } finally {
      setLoadingMore(false)
    }
  }

  const stale = !activity || activity.from !== range.from || activity.to !== range.to

  return (
    <View style={s.flex}>
      <AppHeader />
      <Screen edges={[]}>
        <DateRangeFilter
          key={`${range.from}|${range.to}`}
          from={range.from}
          to={range.to}
          onChange={(next) => {
            setCategory(null)
            setRange(next)
          }}
        />

        {error ? (
          <Alert action={{ label: 'Try again', onPress: load }}>{error}</Alert>
        ) : null}
        {!activity && !error ? <Spinner label="Loading activity" /> : null}

        {activity && activity.transactions.totalItems === 0 && !category && (
          <View style={s.emptyBox}>
            <Text style={s.emptyTitle}>No activity in this range yet</Text>
            <Text style={s.emptyText}>Add the money you spend and receive, and your charts and spending breakdown will appear here.</Text>
            <Button small title="Add transaction" icon="M12 5v14M5 12h14" onPress={() => openAdd()} style={s.center} />
          </View>
        )}

        {activity && (activity.transactions.totalItems > 0 || category) && (
          <View style={[s.gap24, stale && s.stale]}>
            <TotalsTiles spent={activity.totals.spent} received={activity.totals.received} spentLabel="Spent" receivedLabel="Received" />
            <Card>
              <Text style={[s.h3, s.mb16]}>Where your money went</Text>
              <SpendingByCategoryChart spendingByCategory={activity.spendingByCategory} totalSpent={activity.totals.spent} selectedCategory={category} onSelectCategory={setCategory} />
            </Card>
            <Card>
              <Text style={s.h3}>Spending over time</Text>
              <SpendingOverTimeChart spendingOverTime={activity.spendingOverTime} />
            </Card>
            <Card>
              <View style={s.listHead}>
                <View style={s.titleRow}>
                  <Text style={s.h3}>Transactions</Text>
                  <Text style={s.small}>{activity.transactions.totalItems} total</Text>
                </View>
                <AddIconButton onPress={() => openAdd()} />
              </View>
              {category ? (
                <Pressable onPress={() => setCategory(null)} accessibilityRole="button" accessibilityLabel={`Showing ${categoryLabel(category)} only, clear filter`} style={s.filterChip}>
                  <Text style={s.filterText}>Showing {categoryLabel(category)} only ✕</Text>
                </Pressable>
              ) : null}
              {items.length === 0 ? (
                <Text style={s.emptyText}>No transactions in this range.</Text>
              ) : (
                <DayGroupedTransactions items={items} dayTotals={activity.transactions.dayTotals} />
              )}
              {activity.transactions.hasMore && (
                <Button
                  variant="outline"
                  title={loadingMore ? 'Loading…' : `Load more (${activity.transactions.totalItems - items.length} left)`}
                  disabled={loadingMore}
                  onPress={loadMore}
                  style={s.loadMore}
                />
              )}
            </Card>
          </View>
        )}
      </Screen>
    </View>
  )
}

// Choices in the dropdown; "This month" is the default range.
const PRESET_IDS = ['this-month', 'last-7', 'last-month', 'last-3-months']

/** Activity's header: title and range on one line, a small range dropdown, and from/to pickers only for "Custom". */
function DateRangeFilter({ from, to, onChange }) {
  const s = useStyles()
  const [now] = useState(() => new Date())
  const today = toISODate(now)
  const presets = datePresets(now).filter((p) => PRESET_IDS.includes(p.id))
  const activePreset = presets.find((p) => p.from === from && p.to === to)
  const [customOpen, setCustomOpen] = useState(!activePreset)
  const [draftFrom, setDraftFrom] = useState(from)
  const [draftTo, setDraftTo] = useState(to)
  const [error, setError] = useState('')
  const selected = customOpen || !activePreset ? 'custom' : activePreset.id

  function choose(value) {
    setError('')
    if (value === 'custom') {
      setDraftFrom(from)
      setDraftTo(to)
      setCustomOpen(true)
      return
    }
    setCustomOpen(false)
    const preset = presets.find((p) => p.id === value)
    onChange({ from: preset.from, to: preset.to })
  }

  function apply() {
    const problem = validateRange(draftFrom, draftTo)
    setError(problem ?? '')
    if (!problem) onChange({ from: draftFrom, to: draftTo })
  }

  return (
    <View style={s.gap16}>
      <View style={s.headerRow}>
        <View style={s.titleBlock}>
          <H1>Activity</H1>
          <Text style={s.rangeText}>{formatRange(from, to)}</Text>
        </View>
        <SelectField
          compact
          label="Date range"
          value={selected}
          onChange={choose}
          options={[...presets.map((p) => ({ value: p.id, label: p.label })), { value: 'custom', label: 'Custom' }]}
        />
      </View>
      {customOpen && (
        <Card style={s.gap12}>
          <View style={s.dateRow}>
            <DateField style={s.flex1} label="From" value={draftFrom} max={draftTo || today} onChange={setDraftFrom} error={error ? ' ' : null} />
            <DateField style={s.flex1} label="To" value={draftTo} min={draftFrom} max={today} onChange={setDraftTo} error={error ? ' ' : null} />
          </View>
          {error ? <Text style={s.error}>{error}</Text> : null}
          <Text style={s.small}>Up to 1 year, ending today or earlier.</Text>
          <Button title="Apply" onPress={apply} />
        </Card>
      )}
    </View>
  )
}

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

/** Day's net (in minus out) with an explicit sign; cents avoid float drift. */
function dayNet(total) {
  if (!total) return null
  const cents = Math.round(Number(total.received) * 100) - Math.round(Number(total.spent) * 100)
  return formatMoney(String(Math.abs(cents) / 100), { sign: cents >= 0 ? '+' : '-' })
}

function DayGroupedTransactions({ items, dayTotals }) {
  const s = useStyles()
  const totalsByDate = new Map(dayTotals.map((d) => [d.date, d]))
  return (
    <View style={s.gap24}>
      {groupByDay(items).map((g) => {
        const net = dayNet(totalsByDate.get(g.date))
        return (
          <View key={g.date}>
            <View style={s.dayHead}>
              <Text style={s.dayTitle} accessibilityRole="header">{formatDayHeading(g.date)}</Text>
              {net ? <Text style={s.dayNet} accessibilityLabel={`Net for the day: ${net}`}>{net}</Text> : null}
            </View>
            {g.items.map((t, i) => (
              <TransactionRow key={t.id} transaction={t} first={i === 0} />
            ))}
          </View>
        )
      })}
    </View>
  )
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1, backgroundColor: c.paper },
  flex1: { flex: 1 },
  center: { alignSelf: 'center' },
  gap12: { gap: 12 },
  gap16: { gap: 16 },
  gap24: { gap: 24 },
  stale: { opacity: 0.6 },
  mb16: { marginBottom: 16 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dateRow: { flexDirection: 'row', gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  titleBlock: { flex: 1, minWidth: 0 },
  rangeText: { marginTop: 2, fontSize: 16, color: c.muted },
  h3: { fontSize: 18, fontWeight: '700', color: c.ink },
  muted: { fontSize: 17, color: c.muted },
  strong: { fontWeight: '600', color: c.ink },
  small: { fontSize: 14, color: c.muted },
  error: { fontSize: 14, fontWeight: '500', color: c.danger },
  emptyBox: { alignItems: 'center', gap: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: c.dashed, borderRadius: 16, backgroundColor: c.surface, paddingHorizontal: 20, paddingVertical: 40 },
  emptyTitle: { fontSize: 21, fontWeight: '700', color: c.ink, textAlign: 'center' },
  emptyText: { paddingVertical: 8, fontSize: 16, lineHeight: 22, color: c.muted, textAlign: 'center' },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  filterChip: { alignSelf: 'flex-start', marginBottom: 12, borderRadius: 999, backgroundColor: c.brand50, paddingHorizontal: 12, paddingVertical: 6 },
  filterText: { fontSize: 14, fontWeight: '600', color: c.accent },
  dayHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: c.border, paddingBottom: 8 },
  dayTitle: { fontSize: 17, fontWeight: '700', color: c.ink },
  dayNet: { fontSize: 14, fontWeight: '600', color: c.muted },
  loadMore: { marginTop: 16 },
}))
