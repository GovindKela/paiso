import { useState } from 'react'
import { createFixedExpense, deleteFixedExpense, updateFixedExpense } from '../../api/fixedExpensesApi.js'
import { parseAmount } from '../../utils/money.js'
import Alert from '../ui/Alert.jsx'
import Button from '../ui/Button.jsx'
import Dialog from '../ui/Dialog.jsx'
import FieldError from '../ui/FieldError.jsx'
import { inputBase, inputBorder, labelBase } from '../ui/fieldStyles.js'
import FixedCategoryIcon from './FixedCategoryIcon.jsx'
import { FIXED_CATEGORY_ORDER, fixedCategoryInfo, fixedQuickPicks } from './fixedExpenseOptions.js'

const chip = 'rounded-full border px-3.5 py-1.5 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400'

/** Add (no `expense`) or edit/delete a fixed monthly expense. */
export default function FixedExpenseFormDialog({ expense, ageGroup, onClose, onChanged }) {
  const editing = Boolean(expense)
  const [name, setName] = useState(expense?.name ?? '')
  const [category, setCategory] = useState(expense?.category ?? '')
  const [amount, setAmount] = useState(expense?.amount ?? '')
  const [dueDay, setDueDay] = useState(expense?.dueDay ? String(expense.dueDay) : '')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  async function submit(event) {
    event.preventDefault()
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
      if (editing) await updateFixedExpense(expense.id, body)
      else await createFixedExpense(body)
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
      await deleteFixedExpense(expense.id)
      onChanged()
    } catch (err) {
      setFormError(err.message)
      setSaving(false)
    }
  }

  const describedBy = (field) => (errors[field] ? `fixed-${field}-error` : undefined)

  return (
    <Dialog title={editing ? 'Edit fixed expense' : 'Add a fixed expense'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-6">
        {formError && <Alert>{formError}</Alert>}

        {!editing && (
          <div>
            <p className={labelBase} id="fixed-picks-label">Quick picks</p>
            <div role="group" aria-labelledby="fixed-picks-label" className="flex flex-wrap gap-2">
              {fixedQuickPicks(ageGroup).map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => { setName(p.name); setCategory(p.category) }}
                  className={`${chip} ${name === p.name ? 'border-brand-700 bg-brand-700 text-white' : 'border-ink/15 bg-surface text-ink hover:border-brand-600'}`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="fixed-name" className={labelBase}>Name</label>
          <input
            id="fixed-name"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Rent"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={describedBy('name')}
            className={`${inputBase} ${inputBorder(errors.name)} w-full`}
          />
          <FieldError id="fixed-name-error" message={errors.name} />
        </div>

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <label htmlFor="fixed-amount" className={labelBase}>Amount each month</label>
            <input
              id="fixed-amount"
              inputMode="decimal"
              data-autofocus={editing ? undefined : true}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={describedBy('amount')}
              className={`${inputBase} ${inputBorder(errors.amount)} w-full`}
            />
            <FieldError id="fixed-amount-error" message={errors.amount} />
          </div>
          <div>
            <label htmlFor="fixed-due" className={labelBase}>
              Due on <span className="font-normal text-muted">(optional)</span>
            </label>
            <select
              id="fixed-due"
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value)}
              className={`${inputBase} ${inputBorder(errors.dueDay)} w-full text-base sm:w-40`}
            >
              <option value="">No fixed day</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>Day {d}</option>
              ))}
            </select>
          </div>
        </div>

        <fieldset aria-describedby={describedBy('category')}>
          <legend className={labelBase}>Category</legend>
          <div className="grid grid-cols-2 gap-2">
            {FIXED_CATEGORY_ORDER.map((c) => (
              <label
                key={c}
                className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2 text-sm font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-400 ${
                  category === c ? 'border-brand-600 bg-brand-50' : 'border-ink/15 hover:border-brand-600'
                }`}
              >
                <input type="radio" name="fixed-category" value={c} checked={category === c} onChange={() => setCategory(c)} className="sr-only" />
                <FixedCategoryIcon category={c} size="size-9" />
                {fixedCategoryInfo(c).label}
              </label>
            ))}
          </div>
          <FieldError id="fixed-category-error" message={errors.category} />
        </fieldset>

        <Button type="submit" loading={saving && !confirmingDelete} loadingText="Saving…">
          {editing ? 'Save changes' : 'Add fixed expense'}
        </Button>

        {editing && (
          <div className="border-t border-ink/10 pt-5">
            {confirmingDelete ? (
              <div className="space-y-3">
                <p className="text-base">Delete {expense.name}? Payments you already logged stay in your transactions.</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={remove} disabled={saving} className="h-11 rounded-lg bg-danger px-4 text-base font-semibold text-white hover:opacity-90 focus-visible:outline-3 focus-visible:outline-gold-400 disabled:opacity-60">
                    {saving ? 'Deleting…' : 'Yes, delete'}
                  </button>
                  <button type="button" onClick={() => setConfirmingDelete(false)} className="h-11 rounded-lg px-4 text-base font-semibold hover:bg-paper focus-visible:outline-3 focus-visible:outline-gold-400">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmingDelete(true)} className="h-11 rounded-lg px-4 text-base font-semibold text-danger hover:bg-danger-bg focus-visible:outline-3 focus-visible:outline-gold-400">
                Delete fixed expense
              </button>
            )}
          </div>
        )}
      </form>
    </Dialog>
  )
}
