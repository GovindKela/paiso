import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { api, withTz } from '../api/client'
import { DateField } from '../components/DateField'
import { AppHeader } from '../components/layout'
import { Alert, Button, Card, Chip, Field, H1, IconBadge, Screen, Sheet, Spinner, Tile, useStyles as useUi } from '../components/ui'
import { GOAL_TYPE_ORDER, goalTypeInfo } from '../data/goalTypes'
import { useLoader } from '../hooks/useLoader'
import { makeStyles, useTheme } from '../theme'
import { useTransactionEditor } from '../transactions/TransactionEditor'
import { formatShortDate, parseISODate, toISODate } from '../utils/dates'
import { formatMoney, parseAmount } from '../utils/format'

export default function GoalsScreen({ navigation }) {
  const s = useStyles()
  const { changeVersion } = useTransactionEditor()
  const { data, error, reload } = useLoader(() => api(withTz('/api/v1/goals')), [changeVersion])
  // { kind: 'create' | 'edit' | 'add' | 'withdraw' | 'delete', goal? }
  const [dialog, setDialog] = useState(null)
  const [showCompleted, setShowCompleted] = useState(false)

  function afterChange() {
    setDialog(null)
    reload() // any change can move the monthly plan, so refetch the overview
  }

  const cardProps = (goal) => ({
    goal,
    onAdd: () => setDialog({ kind: 'add', goal }),
    onWithdraw: () => setDialog({ kind: 'withdraw', goal }),
    onEdit: () => setDialog({ kind: 'edit', goal }),
    onDelete: () => setDialog({ kind: 'delete', goal }),
  })

  return (
    <View style={s.flex}>
      <AppHeader />
      <Screen edges={[]}>
        <View style={s.headRow}>
          <H1>Goals</H1>
          <Button small title="+ New goal" onPress={() => setDialog({ kind: 'create' })} />
        </View>

        {error ? <Alert action={{ label: 'Try again', onPress: reload }}>{error}</Alert> : null}
        {!data && !error ? <Spinner label="Loading goals" /> : null}

        {data && (
          <>
            <GoalsSummary summary={data.summary} onAddIncome={() => navigation.navigate('Profile', { screen: 'ProfileSection', params: { section: 'money' }, initial: false })} />
            <View style={s.gap12}>
              <Text style={s.h3}>
                Active goals <Text style={s.normal}>({data.goals.length})</Text>
              </Text>
              {data.goals.length === 0 ? (
                <View style={s.emptyBox}>
                  <Text style={s.emptyTitle}>No goals yet</Text>
                  <Text style={s.emptyText}>Saving for a trip, a gadget or a rainy day? Create a goal and Paiso will plan it for you.</Text>
                </View>
              ) : (
                data.goals.map((g) => <GoalCard key={g.id} {...cardProps(g)} />)
              )}
            </View>
            {data.completed.length > 0 && (
              <View style={s.gap12}>
                <Pressable onPress={() => setShowCompleted((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: showCompleted }}>
                  <Text style={s.h3}>
                    {showCompleted ? '⌄' : '›'} Completed <Text style={s.normal}>({data.completed.length})</Text>
                  </Text>
                </Pressable>
                {showCompleted && data.completed.map((g) => <GoalCard key={g.id} {...cardProps(g)} />)}
              </View>
            )}
          </>
        )}
      </Screen>

      {(dialog?.kind === 'create' || dialog?.kind === 'edit') && <GoalForm goal={dialog.goal} onClose={() => setDialog(null)} onSaved={afterChange} />}
      {(dialog?.kind === 'add' || dialog?.kind === 'withdraw') && (
        <ContributionForm goal={dialog.goal} mode={dialog.kind === 'add' ? 'ADD' : 'WITHDRAW'} onClose={() => setDialog(null)} onSaved={afterChange} />
      )}
      {dialog?.kind === 'delete' && <DeleteGoal goal={dialog.goal} onClose={() => setDialog(null)} onDeleted={afterChange} />}
    </View>
  )
}

function Row({ label, value, strong, first }) {
  const s = useStyles()
  return (
    <View style={[s.planRow, !first && s.planDivider]}>
      <Text style={s.planLabel}>{label}</Text>
      <Text style={[s.planValue, strong && s.bold]}>{value}</Text>
    </View>
  )
}

/** The monthly plan: income − usual spending = surplus, compared with what goals need. */
function GoalsSummary({ summary, onAddIncome }) {
  const s = useStyles()
  const { c } = useTheme()
  const status = {
    ON_TRACK: { label: 'On track', bg: c.successBg, color: c.success, icon: 'M5 12l5 5 9-10' },
    AT_RISK: { label: 'At risk', bg: c.warningBg, color: c.warning, icon: 'M12 4l9 16H3l9-16zM12 10v4M12 17h.01' },
  }[summary.status]
  return (
    <Card>
      <View style={s.headRow}>
        <Text style={s.h3}>Your monthly plan</Text>
        {status ? <Badge text={status.label} bg={status.bg} color={status.color} /> : null}
      </View>
      <View style={s.mt12}>
        <Row first label="Monthly income" value={summary.monthlyIncome === null ? 'Not set' : formatMoney(summary.monthlyIncome)} />
        <Row label="Usual spending" value={`${Number(summary.averageMonthlySpending) > 0 ? '−' : ''}${formatMoney(summary.averageMonthlySpending)}`} />
        <Row label="Need to save" value={formatMoney(summary.monthlyGoalSavings)} strong />
      </View>
      {summary.status === 'AT_RISK' || summary.status === 'NO_GOALS' ? (
      <Text style={[s.muted, s.mt12]}>
        {summary.status === 'AT_RISK' && (
          <>
            Your goals need <Text style={[s.bold, { color: c.warning }]}>{formatMoney(summary.shortfall)}</Text> more each month than you usually save. Try a later deadline or a smaller target.
          </>
        )}
        {summary.status === 'NO_GOALS' && 'Set a goal to see how it fits into your month.'}
      </Text>
      ) : null}
      {summary.monthlyIncome === null ? (
        <Text style={[s.muted, s.mt8]}>
          <Text style={s.link} onPress={onAddIncome} accessibilityRole="link">Add your monthly income</Text> to see what you can save.
        </Text>
      ) : null}
    </Card>
  )
}

function Badge({ text, bg, color }) {
  const s = useStyles()
  return <Text style={[s.badge, { backgroundColor: bg, color }]}>{text}</Text>
}

function StatusBadge({ goal }) {
  const { c } = useTheme()
  if (goal.status === 'COMPLETED') return <Badge text="Completed" bg={c.successBg} color={c.success} />
  if (goal.status === 'OVERDUE') return <Badge text="Overdue" bg={c.dangerBg} color={c.danger} />
  if (goal.onPace === true) return <Badge text="On pace" bg={c.successBg} color={c.success} />
  if (goal.onPace === false) return <Badge text="Behind pace" bg={c.warningBg} color={c.warning} />
  return null
}

function Detail({ label, children, sub }) {
  const s = useStyles()
  return (
    <View style={s.detail}>
      <Text style={s.small}>{label}</Text>
      <Text style={s.detailValue}>{children}</Text>
      {sub ? <Text style={s.small}>{sub}</Text> : null}
    </View>
  )
}

function GoalCard({ goal, onAdd, onWithdraw, onEdit, onDelete }) {
  const s = useStyles()
  const saved = Number(goal.savedAmount)
  const percent = Math.min(100, Math.floor((saved / Number(goal.targetAmount)) * 100))
  const completed = goal.status === 'COMPLETED'
  return (
    <Card style={s.gap20}>
      <View style={s.goalHead}>
        <IconBadge d={goalTypeInfo(goal.type).d} tone="gold" />
        <View style={s.flex1}>
          <Text style={s.h3} numberOfLines={1}>{goal.name}</Text>
          <Text style={s.small}>{goalTypeInfo(goal.type).label}</Text>
        </View>
        <StatusBadge goal={goal} />
      </View>
      {goal.note ? <Text style={[s.muted, s.noteUp]}>{goal.note}</Text> : null}
      <View>
        <View style={s.progressHead}>
          <Text style={s.muted}>
            <Text style={s.savedText}>{formatMoney(goal.savedAmount)}</Text> of {formatMoney(goal.targetAmount)}
          </Text>
          <Text style={[s.muted, s.bold]}>{percent}%</Text>
        </View>
        <View style={s.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }} accessibilityLabel={`${goal.name} progress`}>
          <View style={[s.fill, completed && s.fillDone, { width: `${percent}%` }]} />
        </View>
      </View>
      {!completed && (
        <View style={s.details}>
          <Detail label="Deadline" sub={goal.monthsLeft ? `${goal.monthsLeft} month${goal.monthsLeft > 1 ? 's' : ''} left` : null}>{formatShortDate(goal.deadline)}</Detail>
          {goal.status === 'ACTIVE' && <Detail label="Save each month">{formatMoney(goal.monthlyNeeded)}</Detail>}
          {goal.status === 'OVERDUE' && <Detail label="Still needed">{formatMoney(goal.remainingAmount)}</Detail>}
          <Detail label="Projected finish">{goal.projectedFinish ? formatShortDate(goal.projectedFinish) : <Text style={s.smallNormal}>Add money to see a projection</Text>}</Detail>
        </View>
      )}
      {goal.status === 'OVERDUE' ? <Text style={s.overdue}>The deadline has passed. Edit the goal to set a new one.</Text> : null}
      <View style={s.actions}>
        {!completed && <Button small title="Add money" onPress={onAdd} />}
        <Button small variant="outline" title="Withdraw" disabled={saved <= 0} onPress={onWithdraw} />
        <Button small variant="plain" title="Edit" onPress={onEdit} />
        <Button small variant="dangerPlain" title="Delete" onPress={onDelete} />
      </View>
    </Card>
  )
}

function addMonths(date, months) {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(date.getDate(), lastDay)) // Jan 31 + 1 month = Feb 28
  return target
}

function deadlineOptions(today) {
  const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)
  return [
    { id: 'this-month', label: 'This month', date: toISODate(endOfMonth) },
    ...[1, 2, 3, 4, 6].map((n) => ({ id: `${n}m`, label: `${n} month${n > 1 ? 's' : ''}`, date: toISODate(addMonths(today, n)) })),
    { id: '12m', label: '1 year', date: toISODate(addMonths(today, 12)) },
  ]
}

/** Create (no `goal`) or edit. */
function GoalForm({ goal, onClose, onSaved }) {
  const ui = useUi()
  const s = useStyles()
  const editing = Boolean(goal)
  const [now] = useState(() => new Date())
  const today = toISODate(now)
  const maxDate = toISODate(addMonths(now, 120))
  const options = deadlineOptions(now)

  const [name, setName] = useState(goal?.name ?? '')
  const [type, setType] = useState(goal?.type ?? 'INVESTMENT')
  const [target, setTarget] = useState(goal?.targetAmount ?? '')
  const [deadline, setDeadline] = useState(goal?.deadline ?? options[3].date) // default: 3 months
  const [customDeadline, setCustomDeadline] = useState(() => Boolean(goal) && !options.some((o) => o.date === goal.deadline))
  const [starting, setStarting] = useState('')
  const [note, setNote] = useState(goal?.note ?? '')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  function validate() {
    const e = {}
    const amount = parseAmount(target)
    if (!name.trim()) e.name = 'Give your goal a name.'
    if (!amount) e.targetAmount = 'Enter an amount like 40000 or 40000.50.'
    else if (Number(amount) < 100) e.targetAmount = 'Target must be at least 100.'
    else if (Number(amount) > 10_000_000) e.targetAmount = 'Target can be at most 1,00,00,000.'
    if (!parseISODate(deadline)) e.deadline = 'Choose a deadline.'
    else if (deadline < today && deadline !== goal?.deadline) e.deadline = 'Deadline can’t be in the past.'
    else if (deadline > maxDate) e.deadline = 'Deadline can be at most 10 years away.'
    if (!editing && starting.trim()) {
      const start = parseAmount(starting)
      if (!start) e.startingAmount = 'Enter an amount like 5000.'
      else if (amount && Number(start) > Number(amount)) e.startingAmount = 'Starting amount can’t be more than the target.'
    }
    return e
  }

  async function submit() {
    setFormError('')
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length > 0) return
    const body = { name: name.trim(), type, targetAmount: parseAmount(target), deadline, note: note.trim() || null }
    if (!editing && starting.trim()) body.startingAmount = parseAmount(starting)
    setSaving(true)
    try {
      onSaved(editing ? await api(withTz(`/api/v1/goals/${goal.id}`), { method: 'PUT', body }) : await api(withTz('/api/v1/goals'), { method: 'POST', body }))
    } catch (err) {
      setErrors(err.fieldErrors ?? {})
      setFormError(err.message)
      setSaving(false)
    }
  }

  return (
    <Sheet title={editing ? 'Edit goal' : 'New goal'} onClose={onClose}>
      {formError ? <Alert>{formError}</Alert> : null}
      <Field label="What are you saving for?" value={name} onChangeText={setName} maxLength={60} placeholder="e.g. Goa trip" error={errors.name} />
      <View>
        <Text style={ui.label}>Type</Text>
        <View style={local.grid}>
          {GOAL_TYPE_ORDER.map((t) => (
            <Tile key={t} style={local.half} icon={goalTypeInfo(t).d} iconTone="gold" label={goalTypeInfo(t).label} selected={type === t} onPress={() => setType(t)} />
          ))}
        </View>
      </View>
      <Field label="Target amount" value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="40000" error={errors.targetAmount} />
      <View>
        <Text style={ui.label}>By when?</Text>
        <View style={ui.wrap}>
          {options.map((o) => (
            <Chip
              key={o.id}
              size="lg"
              label={o.label}
              selected={!customDeadline && deadline === o.date}
              onPress={() => {
                setCustomDeadline(false)
                setDeadline(o.date)
              }}
            />
          ))}
          <Chip size="lg" label="Pick a date" selected={customDeadline} onPress={() => setCustomDeadline(true)} />
        </View>
        {customDeadline ? <DateField style={s.mt12} value={deadline} min={today} max={maxDate} onChange={setDeadline} error={errors.deadline} /> : null}
        {!customDeadline && errors.deadline ? <Text style={ui.error}>{errors.deadline}</Text> : null}
      </View>
      {!editing && <Field label="Already saved" optional value={starting} onChangeText={setStarting} keyboardType="decimal-pad" placeholder="0" error={errors.startingAmount} />}
      <View>
        <Field label="Note" optional value={note} onChangeText={setNote} maxLength={200} multiline inputStyle={local.note} error={errors.note} />
        <Text style={[s.small, local.counter]}>{note.length}/200</Text>
      </View>
      <Button title={editing ? 'Save changes' : 'Create goal'} loading={saving} loadingText="Saving…" onPress={submit} />
    </Sheet>
  )
}

/** Add money to, or withdraw from, one goal. */
function ContributionForm({ goal, mode, onClose, onSaved }) {
  const s = useStyles()
  const ui = useUi()
  const adding = mode === 'ADD'
  const max = adding ? goal.remainingAmount : goal.savedAmount
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit() {
    setFormError('')
    const value = parseAmount(amount)
    if (!value || Number(value) < 1) return setError('Enter an amount of at least 1.')
    if (Number(value) > Number(max)) return setError(adding ? `You only need ${formatMoney(max)} more.` : `You can withdraw at most ${formatMoney(max)}.`)
    setError('')
    setSaving(true)
    try {
      onSaved(await api(withTz(`/api/v1/goals/${goal.id}/contributions`), { method: 'POST', body: { type: mode, amount: value } }))
    } catch (err) {
      setFormError(err.message)
      setSaving(false)
    }
  }

  return (
    <Sheet title={adding ? `Add money to ${goal.name}` : `Withdraw from ${goal.name}`} onClose={onClose}>
      {formError ? <Alert>{formError}</Alert> : null}
      <Text style={s.muted}>
        Saved {formatMoney(goal.savedAmount)} of {formatMoney(goal.targetAmount)}. {adding ? `${formatMoney(goal.remainingAmount)} to go.` : ''}
      </Text>
      <View>
        <Text style={ui.label}>Amount</Text>
        <View style={local.amountRow}>
          <View style={s.flex1}>
            <Field value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" autoFocus accessibilityLabel="Amount" />
          </View>
          <Button variant="outline" title={adding ? 'All remaining' : 'All'} onPress={() => setAmount(max)} />
        </View>
        {error ? <Text style={ui.error}>{error}</Text> : null}
      </View>
      <Button title={adding ? 'Add money' : 'Withdraw'} loading={saving} loadingText="Saving…" onPress={submit} />
    </Sheet>
  )
}

function DeleteGoal({ goal, onClose, onDeleted }) {
  const s = useStyles()
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  async function confirm() {
    setDeleting(true)
    try {
      await api(`/api/v1/goals/${goal.id}`, { method: 'DELETE' })
      onDeleted()
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }
  return (
    <Sheet title="Delete goal?" onClose={onClose}>
      {error ? <Alert>{error}</Alert> : null}
      <Text style={s.body}>
        <Text style={s.bold}>{goal.name}</Text> and its saving history will be permanently deleted. This can’t be undone.
      </Text>
      <Button variant="dangerFill" title={deleting ? 'Deleting…' : 'Delete goal'} disabled={deleting} onPress={confirm} style={local.full} />
      <Button variant="outline" title="Keep goal" onPress={onClose} style={local.full} />
    </Sheet>
  )
}

const local = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  half: { width: '48.5%' },
  note: { height: 88, paddingTop: 12, textAlignVertical: 'top', fontSize: 17 },
  counter: { marginTop: 4, textAlign: 'right' },
  amountRow: { flexDirection: 'row', gap: 8 },
  full: { alignSelf: 'stretch' },
})

const useStyles = makeStyles((c) => ({
  flex: { flex: 1, backgroundColor: c.paper },
  flex1: { flex: 1 },
  gap12: { gap: 12 },
  gap20: { gap: 20 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  headRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  h3: { fontSize: 18, fontWeight: '700', color: c.ink },
  normal: { fontWeight: '400', color: c.muted },
  bold: { fontWeight: '700' },
  body: { fontSize: 17, lineHeight: 24, color: c.ink },
  muted: { fontSize: 16, lineHeight: 23, color: c.muted },
  small: { fontSize: 14, color: c.muted },
  smallNormal: { fontSize: 14, fontWeight: '400', color: c.muted },
  link: { fontWeight: '600', color: c.accent, textDecorationLine: 'underline' },
  badge: { fontSize: 14, fontWeight: '600', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, overflow: 'hidden' },
  planRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, paddingVertical: 8 },
  planDivider: { borderTopWidth: 1, borderTopColor: c.border },
  planLabel: { flex: 1, fontSize: 16, color: c.muted },
  planValue: { fontSize: 16, fontWeight: '600', color: c.ink },
  emptyBox: { borderWidth: 1, borderStyle: 'dashed', borderColor: c.dashed, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 32, alignItems: 'center', gap: 4 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: c.ink },
  emptyText: { fontSize: 16, lineHeight: 22, color: c.muted, textAlign: 'center' },
  goalHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  noteUp: { marginTop: -8 },
  progressHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  savedText: { fontSize: 21, fontWeight: '700', color: c.ink },
  track: { marginTop: 8, height: 12, borderRadius: 6, backgroundColor: c.brand100, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: c.brand600 },
  fillDone: { backgroundColor: c.success },
  details: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 },
  detail: { width: '50%', paddingRight: 8 },
  detailValue: { marginTop: 2, fontSize: 16, fontWeight: '600', color: c.ink },
  overdue: { borderRadius: 8, backgroundColor: c.dangerBg, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, color: c.danger },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
}))
