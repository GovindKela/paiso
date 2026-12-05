import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { api, withTz } from '../api/client'
import { DateField, TimeField } from '../components/DateField'
import { Alert, Button, Chip, ConfirmRow, Divider, Field, FieldError, Segmented, SelectField, Sheet, Tile, useStyles } from '../components/ui'
import { categoryInfo, MONEY_IN_CATEGORIES, MONEY_OUT_CATEGORIES } from '../data/categories'
import { PAYMENT_METHODS, QUICK_PICKS } from '../data/quickPicks'
import { toISODate } from '../utils/dates'
import { parseAmount } from '../utils/format'

const TransactionEditorContext = createContext(null)
export const useTransactionEditor = () => useContext(TransactionEditorContext)

/** Owns the one add/edit form so Home, Activity and the tab bar's "+" button all share it. */
export function TransactionEditorProvider({ children }) {
  // null = closed; { transaction: null, prefill? } = add; { transaction } = edit
  const [editing, setEditing] = useState(null)
  const [changeVersion, setChangeVersion] = useState(0)

  const openAdd = useCallback((prefill) => setEditing({ transaction: null, prefill: prefill?.title ? prefill : null }), [])
  const openEdit = useCallback((transaction) => setEditing({ transaction }), [])
  const notifyChanged = useCallback(() => setChangeVersion((v) => v + 1), [])
  const value = useMemo(() => ({ openAdd, openEdit, changeVersion, notifyChanged }), [openAdd, openEdit, changeVersion, notifyChanged])

  return (
    <TransactionEditorContext.Provider value={value}>
      {children}
      {editing && (
        <TransactionForm
          transaction={editing.transaction}
          prefill={editing.prefill}
          onClose={() => setEditing(null)}
          onChanged={() => {
            setEditing(null)
            notifyChanged()
          }}
        />
      )}
    </TransactionEditorContext.Provider>
  )
}

const DAY_MS = 86_400_000
const pad = (n) => String(n).padStart(2, '0')

/** Add (no `transaction`) or edit/delete a manual or SMS transaction. */
function TransactionForm({ transaction, prefill, onClose, onChanged }) {
  const s = useStyles()
  const editing = Boolean(transaction)
  const [now] = useState(() => new Date())
  const initialDate = editing ? new Date(transaction.occurredAt) : now
  const seed = transaction ?? prefill

  const [direction, setDirection] = useState(transaction?.direction ?? 'DEBIT')
  const [amount, setAmount] = useState(seed?.amount ?? '')
  const [title, setTitle] = useState(seed?.title ?? '')
  const [category, setCategory] = useState(seed?.category ?? '')
  const [fixedExpenseId, setFixedExpenseId] = useState(seed?.fixedExpenseId ?? '')
  const [fixedExpenses, setFixedExpenses] = useState([])
  const [paymentMethod, setPaymentMethod] = useState(transaction?.paymentMethod ?? 'UPI')
  const [date, setDate] = useState(toISODate(initialDate))
  const [time, setTime] = useState(`${pad(initialDate.getHours())}:${pad(initialDate.getMinutes())}`)
  const [note, setNote] = useState(transaction?.note ?? '')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  // Fixed expenses this payment could cover (money out only).
  useEffect(() => {
    let active = true
    api(withTz('/api/v1/fixed-expenses')).then((list) => active && setFixedExpenses(list)).catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const today = toISODate(now)
  const minDate = toISODate(new Date(now.getTime() - 365 * DAY_MS))
  const categories = direction === 'CREDIT' ? MONEY_IN_CATEGORIES : MONEY_OUT_CATEGORIES

  function switchDirection(next) {
    setDirection(next)
    if (next === 'CREDIT') setFixedExpenseId('')
    if (!(next === 'CREDIT' ? MONEY_IN_CATEGORIES : MONEY_OUT_CATEGORIES).includes(category)) setCategory('')
  }

  function validate() {
    const e = {}
    const value = parseAmount(amount)
    if (!value || Number(value) < 1) e.amount = 'Enter an amount of at least 1, like 250 or 99.50.'
    else if (Number(value) > 10_000_000) e.amount = 'Amount can be at most 1,00,00,000.'
    if (!title.trim()) e.title = 'Enter what it was for, or tap a quick pick.'
    if (!category) e.category = 'Choose a category.'
    const [y, mo, d] = date.split('-').map(Number)
    const [h, mi] = time.split(':').map(Number)
    const when = new Date(y, mo - 1, d, h, mi)
    if (Number.isNaN(when.getTime())) e.occurredAt = 'Choose a date and time.'
    else if (when.getTime() > Date.now() + 5 * 60_000) e.occurredAt = 'The date and time can’t be in the future.'
    else if (date < minDate) e.occurredAt = 'You can add transactions from up to 1 year ago.'
    return { e, value, when }
  }

  async function submit() {
    setFormError('')
    const { e, value, when } = validate()
    setErrors(e)
    if (Object.keys(e).length > 0) return
    const body = {
      title: title.trim(),
      direction,
      amount: value,
      category,
      paymentMethod,
      occurredAt: when.toISOString(),
      note: note.trim() || null,
      fixedExpenseId: direction === 'DEBIT' && fixedExpenseId ? fixedExpenseId : null,
    }
    setSaving(true)
    try {
      if (editing) await api(`/api/v1/transactions/${transaction.id}`, { method: 'PUT', body })
      else await api('/api/v1/transactions', { method: 'POST', body })
      onChanged()
    } catch (err) {
      setErrors(err.fieldErrors ?? {})
      setFormError(err.message)
      setSaving(false)
    }
  }

  async function remove() {
    setSaving(true)
    try {
      await api(`/api/v1/transactions/${transaction.id}`, { method: 'DELETE' })
      onChanged()
    } catch (err) {
      setFormError(err.message)
      setSaving(false)
      setConfirmingDelete(false)
    }
  }

  return (
    <Sheet title={editing ? 'Edit transaction' : 'Add transaction'} onClose={onClose}>
      {formError ? <Alert>{formError}</Alert> : null}

      <Segmented
        tall
        value={direction}
        onChange={switchDirection}
        options={[
          { value: 'DEBIT', label: 'Money out' },
          { value: 'CREDIT', label: 'Money in' },
        ]}
      />

      <Field label="Amount" large value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" autoFocus={!editing} error={errors.amount} />

      <View>
        <Text style={s.label}>Quick picks</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={local.picks} keyboardShouldPersistTaps="handled">
          {QUICK_PICKS[direction].map((p) => (
            <Chip
              key={p.title}
              label={p.title}
              selected={title === p.title && category === p.category}
              onPress={() => {
                setTitle(p.title)
                setCategory(p.category)
                setPaymentMethod(p.paymentMethod)
              }}
            />
          ))}
        </ScrollView>
      </View>

      <Field
        label="What was it for?"
        value={title}
        maxLength={60}
        onChangeText={setTitle}
        placeholder={direction === 'CREDIT' ? 'e.g. Pocket money' : 'e.g. Lunch with friends'}
        error={errors.title}
      />

      <View>
        <Text style={s.label}>Category</Text>
        <View style={local.grid}>
          {categories.map((c) => (
            <Tile key={c} style={local.half} icon={categoryInfo(c).d} label={categoryInfo(c).label} selected={category === c} onPress={() => setCategory(c)} />
          ))}
        </View>
        <FieldError message={errors.category} />
      </View>

      {direction === 'DEBIT' && fixedExpenses.length > 0 && (
        <SelectField
          label="Is this a fixed expense?"
          optional
          value={fixedExpenseId}
          onChange={setFixedExpenseId}
          options={[{ value: '', label: 'No, everyday spending' }, ...fixedExpenses.map((f) => ({ value: f.id, label: `Yes, it pays ${f.name}` }))]}
          hint="Linking it marks that expense paid, so it isn’t counted twice."
        />
      )}

      <View>
        <Text style={s.label}>Paid with</Text>
        <View style={s.wrap}>
          {PAYMENT_METHODS.map((m) => (
            <Chip key={m.value} label={m.label} selected={paymentMethod === m.value} onPress={() => setPaymentMethod(m.value)} />
          ))}
        </View>
      </View>

      <View>
        <Text style={s.label}>When</Text>
        <View style={local.when}>
          <DateField style={local.dateCol} value={date} min={minDate} max={today} onChange={setDate} error={errors.occurredAt ? ' ' : null} />
          <TimeField style={local.timeCol} value={time} onChange={setTime} error={errors.occurredAt} />
        </View>
        <FieldError message={errors.occurredAt} />
      </View>

      <Field label="Note" optional value={note} maxLength={200} onChangeText={setNote} multiline inputStyle={local.note} error={errors.note} />

      <Button title={editing ? 'Save changes' : 'Add transaction'} loading={saving && !confirmingDelete} loadingText="Saving…" onPress={submit} />

      {editing && (
        <>
          <Divider />
          {confirmingDelete ? (
            <ConfirmRow message="Delete this transaction? This can’t be undone." busy={saving} onConfirm={remove} onCancel={() => setConfirmingDelete(false)} />
          ) : (
            <Button small variant="dangerPlain" title="Delete transaction" style={local.dangerBtn} onPress={() => setConfirmingDelete(true)} />
          )}
        </>
      )}
    </Sheet>
  )
}

const local = StyleSheet.create({
  picks: { gap: 8, paddingRight: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  half: { width: '48.5%' },
  when: { flexDirection: 'row', gap: 12 },
  dateCol: { flex: 3 },
  timeCol: { flex: 2 },
  note: { height: 88, paddingTop: 12, textAlignVertical: 'top', fontSize: 17 },
  dangerBtn: { paddingHorizontal: 0 },
})
