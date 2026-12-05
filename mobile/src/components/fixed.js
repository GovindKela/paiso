import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { api, withTz } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { dueLabel, FIXED_CATEGORY_ORDER, fixedCategoryInfo, fixedQuickPicks } from '../data/fixedOptions'
import { makeStyles } from '../theme'
import { useTransactionEditor } from '../transactions/TransactionEditor'
import { formatMoney, parseAmount } from '../utils/format'
import { Alert, Button, Chip, ConfirmRow, Divider, Field, FieldError, IconBadge, SelectField, Sheet, Tile, useStyles as useUi } from './ui'

const DUE_OPTIONS = [{ value: '', label: 'No fixed day' }, ...Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: `Day ${i + 1}` }))]

/**
 * Fixed monthly expenses with this month's Paid / Due status. "Mark paid" opens the transaction form
 * prefilled and linked, so the payment isn't counted twice. Used on Home and in Profile.
 */
export function FixedExpenseList({ expenses, onChanged, showPayActions = true }) {
  const s = useStyles()
  const { user } = useAuth()
  const { openAdd } = useTransactionEditor()
  const [dialog, setDialog] = useState(null) // null | { expense: null } (add) | { expense } (edit)
  const [today] = useState(() => new Date())

  function markPaid(e) {
    openAdd({ title: e.name, amount: e.amount, category: fixedCategoryInfo(e.category).transactionCategory, fixedExpenseId: e.id })
  }

  return (
    <View>
      {expenses.length === 0 ? (
        <Text style={s.empty}>Add rent, bills, EMIs or fees that come every month. Paiso sets them aside before working out what’s safe to spend.</Text>
      ) : (
        expenses.map((e, i) => (
          <View key={e.id} style={[s.row, i > 0 && s.divider]}>
            <Pressable onPress={() => setDialog({ expense: e })} accessibilityRole="button" accessibilityLabel={`Edit ${e.name}`} style={s.main}>
              <IconBadge d={fixedCategoryInfo(e.category).d} size={44} />
              <View style={s.flex1}>
                <Text style={s.name} numberOfLines={1}>{e.name}</Text>
                {e.paidThisMonth || e.dueDate ? (
                  <Text style={[s.status, e.paidThisMonth && s.paid]}>{e.paidThisMonth ? `Paid ${formatMoney(e.paidAmount)} this month` : dueLabel(e, today)}</Text>
                ) : null}
              </View>
              <Text style={s.amount}>{formatMoney(e.amount)}</Text>
            </Pressable>
            {showPayActions && !e.paidThisMonth ? (
              <Pressable onPress={() => markPaid(e)} accessibilityRole="button" style={s.payButton}>
                <Text style={s.payText}>Mark paid</Text>
              </Pressable>
            ) : null}
            {showPayActions && e.paidThisMonth ? <Text style={s.paidBadge}>Paid ✓</Text> : null}
          </View>
        ))
      )}
      <Pressable onPress={() => setDialog({ expense: null })} accessibilityRole="button" style={s.add}>
        <Text style={s.addText}>+ Add fixed expense</Text>
      </Pressable>

      {dialog && (
        <FixedExpenseForm
          expense={dialog.expense}
          ageGroup={user?.ageGroup}
          onClose={() => setDialog(null)}
          onChanged={() => {
            setDialog(null)
            onChanged()
          }}
        />
      )}
    </View>
  )
}

/** Add (no `expense`) or edit/delete a fixed monthly expense. */
function FixedExpenseForm({ expense, ageGroup, onClose, onChanged }) {
  const ui = useUi()
  const editing = Boolean(expense)
  const [name, setName] = useState(expense?.name ?? '')
  const [category, setCategory] = useState(expense?.category ?? '')
  const [amount, setAmount] = useState(expense?.amount ?? '')
  const [dueDay, setDueDay] = useState(expense?.dueDay ? String(expense.dueDay) : '')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  async function submit() {
    setFormError('')
    const e = {}
    const value = parseAmount(amount)
    if (!name.trim()) e.name = 'Give it a name, like Rent.'
    if (!category) e.category = 'Choose a category.'
    if (!value || Number(value) < 1) e.amount = 'Enter the monthly amount, like 15000.'
    else if (Number(value) > 10_000_000) e.amount = 'Amount can be at most 1,00,00,000.'
    setErrors(e)
    if (Object.keys(e).length > 0) return
    const body = { name: name.trim(), category, amount: value, dueDay: dueDay ? Number(dueDay) : null }
    setSaving(true)
    try {
      if (editing) await api(withTz(`/api/v1/fixed-expenses/${expense.id}`), { method: 'PUT', body })
      else await api(withTz('/api/v1/fixed-expenses'), { method: 'POST', body })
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
      await api(`/api/v1/fixed-expenses/${expense.id}`, { method: 'DELETE' })
      onChanged()
    } catch (err) {
      setFormError(err.message)
      setSaving(false)
    }
  }

  return (
    <Sheet title={editing ? 'Edit fixed expense' : 'Add a fixed expense'} onClose={onClose}>
      {formError ? <Alert>{formError}</Alert> : null}
      {!editing && (
        <View>
          <Text style={ui.label}>Quick picks</Text>
          <View style={ui.wrap}>
            {fixedQuickPicks(ageGroup).map((p) => (
              <Chip
                key={p.name}
                label={p.name}
                selected={name === p.name}
                onPress={() => {
                  setName(p.name)
                  setCategory(p.category)
                }}
              />
            ))}
          </View>
        </View>
      )}
      <Field label="Name" value={name} maxLength={60} onChangeText={setName} placeholder="e.g. Rent" error={errors.name} />
      <Field label="Amount each month" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" autoFocus={!editing} error={errors.amount} />
      <SelectField label="Due on" optional value={dueDay} options={DUE_OPTIONS} onChange={setDueDay} />
      <View>
        <Text style={ui.label}>Category</Text>
        <View style={local.grid}>
          {FIXED_CATEGORY_ORDER.map((c) => (
            <Tile key={c} style={local.half} icon={fixedCategoryInfo(c).d} label={fixedCategoryInfo(c).label} selected={category === c} onPress={() => setCategory(c)} />
          ))}
        </View>
        <FieldError message={errors.category} />
      </View>
      <Button title={editing ? 'Save changes' : 'Add fixed expense'} loading={saving && !confirmingDelete} loadingText="Saving…" onPress={submit} />
      {editing && (
        <>
          <Divider />
          {confirmingDelete ? (
            <ConfirmRow message={`Delete ${expense.name}? Payments you already logged stay in your transactions.`} busy={saving} onConfirm={remove} onCancel={() => setConfirmingDelete(false)} />
          ) : (
            <Button small variant="dangerPlain" title="Delete fixed expense" style={local.flush} onPress={() => setConfirmingDelete(true)} />
          )}
        </>
      )}
    </Sheet>
  )
}

const local = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  half: { width: '48.5%' },
  flush: { paddingHorizontal: 0 },
})

const useStyles = makeStyles((c) => ({
  flex1: { flex: 1, minWidth: 0 },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderColor: c.dashed, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 24, textAlign: 'center', fontSize: 16, lineHeight: 22, color: c.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: c.border },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 17, fontWeight: '600', color: c.ink },
  status: { fontSize: 14, color: c.muted },
  paid: { color: c.success },
  amount: { fontSize: 17, fontWeight: '700', color: c.ink },
  payButton: { borderWidth: 1, borderColor: c.borderStrong, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  payText: { fontSize: 14, fontWeight: '600', color: c.accent },
  paidBadge: { fontSize: 12, fontWeight: '600', color: c.success, backgroundColor: c.successBg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, overflow: 'hidden' },
  add: { marginTop: 12, alignSelf: 'flex-start', paddingVertical: 8, paddingRight: 8 },
  addText: { fontSize: 17, fontWeight: '600', color: c.accent },
}))
