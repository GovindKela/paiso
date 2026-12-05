import { useEffect, useState } from 'react'
import { getFixedExpenses } from '../../api/fixedExpensesApi.js'
import { createTransaction, deleteTransaction, updateTransaction } from '../../api/transactionsApi.js'
import { toISODate } from '../../utils/dates.js'
import { parseAmount } from '../../utils/money.js'
import Alert from '../ui/Alert.jsx'
import Button from '../ui/Button.jsx'
import Dialog from '../ui/Dialog.jsx'
import FieldError from '../ui/FieldError.jsx'
import { inputBase, inputBorder, labelBase } from '../ui/fieldStyles.js'
import CategoryIcon from './CategoryIcon.jsx'
import { categoryInfo, MONEY_IN_CATEGORIES, MONEY_OUT_CATEGORIES } from './categories.js'
import { PAYMENT_METHODS, QUICK_PICKS } from './quickPicks.js'

const DAY_MS = 86_400_000
const chip = 'rounded-full border px-3.5 py-1.5 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400'
const chipOn = 'border-brand-700 bg-brand-700 text-white'
const chipOff = 'border-ink/15 bg-surface text-ink hover:border-brand-600'

const pad = (n) => String(n).padStart(2, '0')
const toTimeInput = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`

/** Add (no `transaction`) or edit/delete a manual transaction. */
export default function TransactionFormDialog({ transaction, prefill, onClose, onChanged }) {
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
  const [time, setTime] = useState(toTimeInput(initialDate))
  const [note, setNote] = useState(transaction?.note ?? '')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  // Fixed expenses this payment could cover (shown for money out only).
  useEffect(() => {
    let active = true
    getFixedExpenses().then((list) => active && setFixedExpenses(list)).catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const today = toISODate(now)
  const minDate = toISODate(new Date(now.getTime() - 365 * DAY_MS))
  const categories = direction === 'CREDIT' ? MONEY_IN_CATEGORIES : MONEY_OUT_CATEGORIES

  function switchDirection(next) {
    setDirection(next)
    if (next === 'CREDIT') setFixedExpenseId('') // only money out can pay a fixed expense
    if (!(next === 'CREDIT' ? MONEY_IN_CATEGORIES : MONEY_OUT_CATEGORIES).includes(category)) setCategory('')
  }

  function applyQuickPick(pick) {
    setTitle(pick.title)
    setCategory(pick.category)
    setPaymentMethod(pick.paymentMethod)
  }

  function validate() {
    const e = {}
    const value = parseAmount(amount)
    if (!value || Number(value) < 1) e.amount = 'Enter an amount of at least 1, like 250 or 99.50.'
    else if (Number(value) > 10_000_000) e.amount = 'Amount can be at most 1,00,00,000.'
    if (!title.trim()) e.title = 'Enter what it was for, or tap a quick pick.'
    if (!category) e.category = 'Choose a category.'
    const when = new Date(`${date}T${time}`)
    if (!date || !time || Number.isNaN(when.getTime())) e.occurredAt = 'Choose a date and time.'
    else if (when.getTime() > Date.now() + 5 * 60_000) e.occurredAt = 'The date and time can’t be in the future.'
    else if (date < minDate) e.occurredAt = 'You can add transactions from up to 1 year ago.'
    return { e, value, when }
  }

  async function submit(event) {
    event.preventDefault()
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
      if (editing) await updateTransaction(transaction.id, body)
      else await createTransaction(body)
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
      await deleteTransaction(transaction.id)
      onChanged()
    } catch (err) {
      setFormError(err.message)
      setSaving(false)
      setConfirmingDelete(false)
    }
  }

  const describedBy = (field) => (errors[field] ? `${field}-error` : undefined)

  return (
    <Dialog title={editing ? 'Edit transaction' : 'Add transaction'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-6">
        {formError && <Alert>{formError}</Alert>}

        <div role="group" aria-label="Money in or out" className="grid grid-cols-2 gap-1 rounded-xl bg-paper p-1">
          {[
            { value: 'DEBIT', label: 'Money out' },
            { value: 'CREDIT', label: 'Money in' },
          ].map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={direction === o.value}
              onClick={() => switchDirection(o.value)}
              className={`h-11 rounded-lg text-base font-semibold focus-visible:outline-3 focus-visible:outline-gold-400 ${
                direction === o.value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="txn-amount" className={labelBase}>Amount</label>
          <input
            id="txn-amount"
            inputMode="decimal"
            data-autofocus={editing ? undefined : true}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={describedBy('amount')}
            className={`${inputBase} ${inputBorder(errors.amount)} w-full text-2xl font-bold`}
          />
          <FieldError id="amount-error" message={errors.amount} />
        </div>

        <div>
          <p className={labelBase} id="quick-picks-label">Quick picks</p>
          <div role="group" aria-labelledby="quick-picks-label" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {QUICK_PICKS[direction].map((p) => (
              <button
                key={p.title}
                type="button"
                onClick={() => applyQuickPick(p)}
                className={`${chip} shrink-0 ${title === p.title && category === p.category ? chipOn : chipOff}`}
              >
                {p.title}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="txn-title" className={labelBase}>What was it for?</label>
          <input
            id="txn-title"
            value={title}
            maxLength={60}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={direction === 'CREDIT' ? 'e.g. Pocket money' : 'e.g. Lunch with friends'}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={describedBy('title')}
            className={`${inputBase} ${inputBorder(errors.title)} w-full`}
          />
          <FieldError id="title-error" message={errors.title} />
        </div>

        <fieldset aria-describedby={describedBy('category')}>
          <legend className={labelBase}>Category</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {categories.map((c) => (
              <label
                key={c}
                className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2 text-sm font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-400 ${
                  category === c ? 'border-brand-600 bg-brand-50' : 'border-ink/15 hover:border-brand-600'
                }`}
              >
                <input type="radio" name="txn-category" value={c} checked={category === c} onChange={() => setCategory(c)} className="sr-only" />
                <CategoryIcon category={c} size="size-9" />
                {categoryInfo(c).label}
              </label>
            ))}
          </div>
          <FieldError id="category-error" message={errors.category} />
        </fieldset>

        {direction === 'DEBIT' && fixedExpenses.length > 0 && (
          <div>
            <label htmlFor="txn-fixed" className={labelBase}>
              Is this a fixed expense? <span className="font-normal text-muted">(optional)</span>
            </label>
            <select
              id="txn-fixed"
              value={fixedExpenseId}
              onChange={(e) => setFixedExpenseId(e.target.value)}
              aria-describedby="txn-fixed-hint"
              className={`${inputBase} ${inputBorder(errors.fixedExpenseId)} w-full text-base`}
            >
              <option value="">No, everyday spending</option>
              {fixedExpenses.map((f) => (
                <option key={f.id} value={f.id}>Yes, it pays {f.name}</option>
              ))}
            </select>
            <p id="txn-fixed-hint" className="mt-2 text-sm text-muted">Linking it marks that expense paid, so it isn’t counted twice.</p>
          </div>
        )}

        <fieldset>
          <legend className={labelBase}>Paid with</legend>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m.value}
                type="button"
                aria-pressed={paymentMethod === m.value}
                onClick={() => setPaymentMethod(m.value)}
                className={`${chip} ${paymentMethod === m.value ? chipOn : chipOff}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset aria-describedby={describedBy('occurredAt')}>
          <legend className={labelBase}>When</legend>
          <div className="flex flex-wrap gap-3">
            <div>
              <label htmlFor="txn-date" className="sr-only">Date</label>
              <input
                id="txn-date"
                type="date"
                value={date}
                min={minDate}
                max={today}
                onChange={(e) => setDate(e.target.value)}
                aria-invalid={Boolean(errors.occurredAt)}
                className={`${inputBase} ${inputBorder(errors.occurredAt)} w-48 text-base`}
              />
            </div>
            <div>
              <label htmlFor="txn-time" className="sr-only">Time</label>
              <input
                id="txn-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                aria-invalid={Boolean(errors.occurredAt)}
                className={`${inputBase} ${inputBorder(errors.occurredAt)} w-36 text-base`}
              />
            </div>
          </div>
          <FieldError id="occurredAt-error" message={errors.occurredAt} />
        </fieldset>

        <div>
          <label htmlFor="txn-note" className={labelBase}>
            Note <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id="txn-note"
            value={note}
            maxLength={200}
            rows={2}
            onChange={(e) => setNote(e.target.value)}
            className={`${inputBase} ${inputBorder(errors.note)} h-auto w-full py-3 text-base`}
          />
          <FieldError id="note-error" message={errors.note} />
        </div>

        <Button type="submit" loading={saving && !confirmingDelete} loadingText="Saving…">
          {editing ? 'Save changes' : 'Add transaction'}
        </Button>

        {editing && (
          <div className="border-t border-ink/10 pt-5">
            {confirmingDelete ? (
              <div className="space-y-3">
                <p className="text-base">Delete this transaction? This can’t be undone.</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={remove}
                    disabled={saving}
                    className="h-11 rounded-lg bg-danger px-4 text-base font-semibold text-white hover:opacity-90 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400 disabled:opacity-60"
                  >
                    {saving ? 'Deleting…' : 'Yes, delete'}
                  </button>
                  <button type="button" onClick={() => setConfirmingDelete(false)} className="h-11 rounded-lg px-4 text-base font-semibold hover:bg-paper focus-visible:outline-3 focus-visible:outline-gold-400">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="h-11 rounded-lg px-4 text-base font-semibold text-danger hover:bg-danger-bg focus-visible:outline-3 focus-visible:outline-gold-400"
              >
                Delete transaction
              </button>
            )}
          </div>
        )}
      </form>
    </Dialog>
  )
}
