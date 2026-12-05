import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, Text, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { api } from '../api/client'
import { useLoader } from '../hooks/useLoader'
import { makeStyles, useTheme } from '../theme'
import { useTransactionEditor } from '../transactions/TransactionEditor'
import { formatShortDate, toISODate } from '../utils/dates'
import { formatMoney, formatTime } from '../utils/format'
import { Alert, Button, Card, Icon, Muted, Segmented } from './ui'

export const PERIOD_LABELS = {
  MONTH: { tab: 'Monthly', title: 'Safe to spend this month' },
  WEEK: { tab: 'Weekly', title: 'Safe to spend this week' },
  DAY: { tab: 'Daily', title: 'Safe to spend today' },
}
const KEY = { MONTH: 'month', WEEK: 'week', DAY: 'day' }

// Semicircle centred at (100, 100), radius 84: length π·84.
const ARC = 'M 16 100 A 84 84 0 0 1 184 100'
const ARC_LENGTH = Math.PI * 84
const AnimatedPath = Animated.createAnimatedComponent(Path)

/** Colour plus a word, so the status never relies on colour alone. */
function statusFor(ratio, overBudget, c) {
  if (overBudget) return { label: 'Over budget', color: c.danger }
  if (ratio > 0.5) return { label: 'On track', color: c.success }
  if (ratio >= 0.2) return { label: 'Go easy', color: c.warning }
  return { label: 'Almost out', color: c.danger }
}

export function SafeToSpendMeter({ amount, limit, period }) {
  const s = useStyles()
  const { c } = useTheme()
  const ratio = Number(limit) > 0 ? Math.min(Math.max(Number(amount) / Number(limit), 0), 1) : 0
  const overBudget = Number(amount) < 0
  const status = statusFor(ratio, overBudget, c)
  const title = PERIOD_LABELS[period].title
  const amountText = formatMoney(amount, overBudget ? { sign: '-' } : undefined)
  const limitText = formatMoney(limit)

  // Fill from empty so the arc animates in, like the website.
  const fill = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(fill, { toValue: ratio, duration: 700, useNativeDriver: false }).start()
  }, [ratio, fill])
  const offset = fill.interpolate({ inputRange: [0, 1], outputRange: [ARC_LENGTH, 0] })

  return (
    <View accessible accessibilityLabel={`${title}: ${amountText} of ${limitText}. ${status.label}.`} style={s.meter}>
      <Svg viewBox="0 0 200 110" width="100%" height="100%" style={s.meterSvg}>
        <Path d={ARC} fill="none" strokeWidth={16} strokeLinecap="round" stroke={c.brand100} />
        {ratio > 0 ? (
          <AnimatedPath d={ARC} fill="none" strokeWidth={16} strokeLinecap="round" stroke={status.color} strokeDasharray={`${ARC_LENGTH}`} strokeDashoffset={offset} />
        ) : null}
      </Svg>
      <View style={s.meterText}>
        <Text style={s.meterTitle}>{title}</Text>
        <Text style={s.meterAmount} adjustsFontSizeToFit numberOfLines={1}>{amountText}</Text>
        <Text style={s.meterSub}>
          of {limitText} · <Text style={[s.bold, { color: status.color }]}>{status.label}</Text>
        </Text>
      </View>
    </View>
  )
}

export function TotalsTiles({ spent, received, spentLabel = 'Spent today', receivedLabel = 'Received today' }) {
  const s = useStyles()
  return (
    <View style={s.tiles}>
      <View style={s.tile}>
        <Text style={s.tileLabel}>{spentLabel}</Text>
        <Text style={s.tileValue} adjustsFontSizeToFit numberOfLines={1}>{formatMoney(spent)}</Text>
      </View>
      <View style={s.tile}>
        <Text style={s.tileLabel}>{receivedLabel}</Text>
        <Text style={[s.tileValue, s.success]} adjustsFontSizeToFit numberOfLines={1}>{formatMoney(received)}</Text>
      </View>
    </View>
  )
}

function Line({ label, value, strong, minus }) {
  const s = useStyles()
  return (
    <View style={s.line}>
      <Text style={strong ? s.lineStrongLabel : s.lineLabel}>{label}</Text>
      <Text style={strong ? s.lineStrongValue : s.lineValue}>
        {minus && Number(value) > 0 ? '−' : ''}
        {formatMoney(value)}
      </Text>
    </View>
  )
}

/** Monthly / Weekly / Daily switch, the meter, "How is this worked out?" and today's totals. */
export function SafeToSpendCard({ safeToSpend, today }) {
  const s = useStyles()
  const { c } = useTheme()
  const [period, setPeriod] = useState(safeToSpend.preferredPeriod ?? 'MONTH')
  const [open, setOpen] = useState(false)
  const figures = safeToSpend[KEY[period]]
  const b = safeToSpend.breakdown

  function choose(next) {
    setPeriod(next)
    api('/api/v1/profile/safe-to-spend-period', { method: 'PUT', body: { period: next } }).catch(() => {})
  }

  return (
    <Card style={s.gap20}>
      <View style={s.segmentBox}>
        <Segmented value={period} onChange={choose} options={['MONTH', 'WEEK', 'DAY'].map((p) => ({ value: p, label: PERIOD_LABELS[p].tab }))} />
      </View>
      <View style={s.infoRow}>
        <Pressable
          onPress={() => setOpen((o) => !o)}
          accessibilityRole="button"
          accessibilityLabel="How is this worked out?"
          accessibilityState={{ expanded: open }}
          hitSlop={8}
          style={[s.infoButton, open && s.infoButtonOn]}
        >
          <Icon d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01" size={20} strokeWidth={2} color={open ? c.accent : c.muted} />
        </Pressable>
      </View>
      <SafeToSpendMeter amount={figures.amount} limit={figures.limit} period={period} />
      {open && (
        <View style={s.details}>
          <Text style={s.detailsSummary}>How is this worked out?</Text>
          <View style={s.detailsBody}>
            <Line label="Monthly income" value={b.income} />
            <Line label="Fixed expenses" value={b.fixedExpenses} minus />
            <Line label="Saving for goals" value={b.goalSavings} minus />
            <Line label="To spend this month" value={b.spendable} strong />
            <Line label="Spent so far" value={b.spent} minus />
            <Line label="Left this month" value={safeToSpend.month.amount} strong />
            <Text style={s.small}>
              Weekly and daily split what’s left over the {b.daysLeft} day{b.daysLeft > 1 ? 's' : ''} left this month.
            </Text>
          </View>
        </View>
      )}
      <TotalsTiles spent={today.spent} received={today.received} />
    </Card>
  )
}

/** Shown in place of the meter until a monthly income is set. */
export function SetIncomePrompt({ onAdd }) {
  const s = useStyles()
  const { c } = useTheme()
  return (
    <View style={s.prompt}>
      <View style={s.promptIcon}>
        <Icon d="M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" size={28} color={c.accent} />
      </View>
      <Text style={s.promptTitle}>How much is safe to spend today?</Text>
      <Muted style={s.center}>Add your monthly income and Paiso will work out a daily amount for you.</Muted>
      <Button small title="Add monthly income" onPress={onAdd} style={s.promptButton} />
    </View>
  )
}

function Step({ done, title, action, onPress, first }) {
  const s = useStyles()
  return (
    <View style={[s.step, !first && s.dividerTop]}>
      <View style={[s.stepDot, done && s.stepDotDone]}>
        {done ? <Icon d="M5 12l5 5 9-10" size={16} color="#fff" strokeWidth={3} /> : null}
      </View>
      <Text style={[s.stepTitle, done && s.stepDone]} accessibilityLabel={`${title}${done ? ' (done)' : ' (to do)'}`}>{title}</Text>
      {!done && (
        <Pressable onPress={onPress} accessibilityRole="button" style={s.smallAction}>
          <Text style={s.smallActionText}>{action}</Text>
        </Pressable>
      )}
    </View>
  )
}

/** First-steps checklist for new users. Hidden once all steps are done. */
export function GettingStarted({ status, onGoals, onProfile }) {
  const s = useStyles()
  const { openAdd } = useTransactionEditor()
  if (status.addedTransaction && status.createdGoal && status.completedProfile) return null
  const doneCount = [status.addedTransaction, status.createdGoal, status.completedProfile].filter(Boolean).length
  return (
    <Card>
      <View style={s.head}>
        <Text style={s.h3}>Get started</Text>
        <Text style={s.small}>{doneCount} of 3 done</Text>
      </View>
      <View style={s.mt8}>
        <Step first done={status.addedTransaction} title="Add your first transaction" action="Add" onPress={() => openAdd()} />
        <Step done={status.createdGoal} title="Set a savings goal" action="Set goal" onPress={onGoals} />
        <Step done={status.completedProfile} title="Complete your profile" action="Complete" onPress={onProfile} />
      </View>
    </Card>
  )
}

function ReviewButton({ yes, label, onPress, disabled }) {
  const s = useStyles()
  const { c } = useTheme()
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} style={({ pressed }) => [s.reviewBtn, yes ? s.reviewYes : s.reviewNo, (pressed || disabled) && s.dim]}>
      <Icon d={yes ? 'M5 12l5 5 9-10' : 'M6 6l12 12M18 6 6 18'} size={18} color={yes ? '#fff' : c.danger} strokeWidth={2.6} />
    </Pressable>
  )
}

function when(iso) {
  return `${formatShortDate(toISODate(new Date(iso)))}, ${formatTime(iso)}`
}

/** Imported SMS transactions waiting for a decision. Hidden when there's nothing to review. */
export function ReviewInbox() {
  const s = useStyles()
  const { changeVersion, notifyChanged } = useTransactionEditor()
  // Reloads whenever Home comes into view too: an SMS import elsewhere (Profile, sign-up) may have added items.
  const { data, setData } = useLoader(() => api('/api/v1/imports/review'), [changeVersion])
  const items = data ?? []
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  if (items.length === 0) return null

  async function act(id, kind) {
    setBusyId(id)
    setError('')
    try {
      if (kind === 'discard') await api(`/api/v1/imports/review/${id}`, { method: 'DELETE' })
      else await api(`/api/v1/imports/review/${id}/${kind}`, { method: 'POST' })
      setData((list) => list.filter((i) => i.transaction.id !== id))
      notifyChanged()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Card tone="gold">
      <View style={s.head}>
        <Text style={[s.h3, s.flex1]}>Need review</Text>
        <Text style={s.small}>{items.length} to review</Text>
      </View>
      {error ? <View style={s.mt12}><Alert>{error}</Alert></View> : null}
      {items.map(({ transaction: t, duplicateOf: d }, i) => {
        const isCredit = t.direction === 'CREDIT'
        const busy = busyId === t.id
        const dup = t.reviewStatus === 'POSSIBLE_DUPLICATE'
        return (
          <View key={t.id} style={[s.reviewItem, i > 0 && s.dividerTop]}>
            <View style={s.reviewRow}>
              <View style={s.flex1}>
                <Text style={s.reviewTitle} numberOfLines={1}>{t.title}</Text>
                <Text style={s.small}>
                  {when(t.occurredAt)}
                  {t.bank ? ` · ${t.bank}${t.accountLast4 ? ` ••${t.accountLast4}` : ''}` : ''}
                </Text>
              </View>
              <Text style={[s.reviewAmount, isCredit && s.success]}>{formatMoney(t.amount, { sign: isCredit ? '+' : '-' })}</Text>
              {/* ✓ counts it (duplicate: keep both); ✕ drops it (duplicate: keep only your entry). */}
              <ReviewButton yes disabled={busy} label={dup ? `Keep both: ${t.title}` : `Looks right: ${t.title}`} onPress={() => act(t.id, 'confirm')} />
              <ReviewButton disabled={busy} label={dup ? `Same as my entry, remove this copy: ${t.title}` : `Not a transaction: ${t.title}`} onPress={() => act(t.id, dup ? 'merge' : 'discard')} />
            </View>
            {dup && d ? <Text style={[s.small, s.warning, s.mt4]}>Looks like “{d.title}” you added ({when(d.occurredAt)}).</Text> : null}
          </View>
        )
      })}
    </Card>
  )
}

const useStyles = makeStyles((c) => ({
  flex1: { flex: 1 },
  center: { textAlign: 'center' },
  bold: { fontWeight: '600' },
  gap20: { gap: 20 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  h3: { fontSize: 18, fontWeight: '700', color: c.ink },
  small: { fontSize: 14, color: c.muted, lineHeight: 20 },
  success: { color: c.success },
  warning: { color: c.warning },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  dividerTop: { borderTopWidth: 1, borderTopColor: c.border },
  segmentBox: { alignSelf: 'center', width: '100%', maxWidth: 320 },
  meter: { alignSelf: 'center', width: '100%', maxWidth: 320, aspectRatio: 200 / 110 },
  meterSvg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  meterText: { position: 'absolute', left: 0, right: 0, bottom: 2, alignItems: 'center' },
  meterTitle: { fontSize: 14, fontWeight: '600', color: c.muted },
  meterAmount: { fontSize: 36, fontWeight: '700', letterSpacing: -0.5, color: c.ink, paddingHorizontal: 40 },
  meterSub: { marginTop: 2, fontSize: 14, color: c.muted },
  details: { borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 },
  detailsSummary: { fontSize: 15, fontWeight: '600', color: c.accent },
  detailsBody: { marginTop: 8 },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 6 },
  lineLabel: { fontSize: 15, color: c.muted },
  lineValue: { fontSize: 15, color: c.ink },
  lineStrongLabel: { fontSize: 15, fontWeight: '600', color: c.ink },
  lineStrongValue: { fontSize: 15, fontWeight: '700', color: c.ink },
  tiles: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1, borderWidth: 1, borderColor: c.border, borderRadius: 12, backgroundColor: c.surface, paddingHorizontal: 16, paddingVertical: 12 },
  tileLabel: { fontSize: 14, fontWeight: '600', color: c.muted },
  tileValue: { marginTop: 4, fontSize: 21, fontWeight: '700', color: c.ink },
  prompt: { alignItems: 'center', gap: 12, paddingVertical: 16 },
  promptIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: c.brand50, alignItems: 'center', justifyContent: 'center' },
  promptTitle: { fontSize: 21, fontWeight: '700', color: c.ink, textAlign: 'center' },
  promptButton: { alignSelf: 'center' },
  step: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12 },
  stepDot: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: c.inputBorder, alignItems: 'center', justifyContent: 'center' },
  stepDotDone: { borderColor: c.success, backgroundColor: c.success },
  stepTitle: { flex: 1, fontSize: 17, fontWeight: '600', color: c.ink },
  stepDone: { color: c.muted, textDecorationLine: 'line-through' },
  smallAction: { borderWidth: 1, borderColor: c.borderStrong, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  smallActionText: { fontSize: 15, fontWeight: '600', color: c.accent },
  reviewItem: { paddingVertical: 12 },
  reviewRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reviewBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  reviewYes: { backgroundColor: c.brand700 },
  reviewNo: { borderWidth: 1, borderColor: c.danger },
  dim: { opacity: 0.6 },
  infoRow: { alignSelf: 'center', width: '100%', maxWidth: 320, alignItems: 'flex-end', marginTop: -12 },
  infoButton: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  infoButtonOn: { backgroundColor: c.brand50 },
  reviewTitle: { fontSize: 17, fontWeight: '600', color: c.ink },
  reviewAmount: { fontSize: 17, fontWeight: '700', color: c.ink },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
}))
