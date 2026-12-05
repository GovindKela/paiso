import { useState } from 'react'
import { createGoal, updateGoal } from '../../api/goalsApi.js'
import { parseISODate, toISODate } from '../../utils/dates.js'
import { parseAmount } from '../../utils/money.js'
import Alert from '../ui/Alert.jsx'
import Button from '../ui/Button.jsx'
import Dialog from '../ui/Dialog.jsx'
import FieldError from '../ui/FieldError.jsx'
import { inputBase, inputBorder, labelBase } from '../ui/fieldStyles.js'
import { GOAL_TYPE_ORDER, goalTypeInfo } from './goalTypes.js'
import GoalTypeIcon from './GoalTypeIcon.jsx'

function addMonths(date, months) {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(date.getDate(), lastDay)) // Jan 31 + 1 month = Feb 28, not Mar 3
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

const chip = 'rounded-full border px-4 py-2 text-base font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400'
const chipOn = 'border-brand-700 bg-brand-700 text-white'
const chipOff = 'border-ink/15 bg-surface text-ink hover:border-brand-600'

/** Create (no `goal`) or edit (`goal` given). Calls onSaved(goal) after the server accepts it. */
export default function GoalFormDialog({ goal, onClose, onSaved }) {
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

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length > 0) return

    const body = { name: name.trim(), type, targetAmount: parseAmount(target), deadline, note: note.trim() || null }
    if (!editing && starting.trim()) body.startingAmount = parseAmount(starting)

    setSaving(true)
    try {
      const saved = editing ? await updateGoal(goal.id, body) : await createGoal(body)
      onSaved(saved)
    } catch (err) {
      setErrors(err.fieldErrors ?? {})
      setFormError(err.message)
      setSaving(false)
    }
  }

  const describedBy = (field) => (errors[field] ? `${field}-error` : undefined)

  return (
    <Dialog title={editing ? 'Edit goal' : 'New goal'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {formError && <Alert>{formError}</Alert>}

        <div>
          <label htmlFor="goal-name" className={labelBase}>What are you saving for?</label>
          <input
            id="goal-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="e.g. Goa trip"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={describedBy('name')}
            className={`${inputBase} ${inputBorder(errors.name)} w-full`}
          />
          <FieldError id="name-error" message={errors.name} />
        </div>

        <fieldset>
          <legend className={labelBase}>Type</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {GOAL_TYPE_ORDER.map((t) => (
              <label
                key={t}
                className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2 text-sm font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-400 ${
                  type === t ? 'border-brand-700 bg-brand-50' : 'border-ink/15 hover:border-brand-600'
                }`}
              >
                <input type="radio" name="goal-type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
                <GoalTypeIcon type={t} size="size-9" />
                {goalTypeInfo(t).label}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="goal-target" className={labelBase}>Target amount</label>
          <input
            id="goal-target"
            inputMode="decimal"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="40000"
            aria-invalid={Boolean(errors.targetAmount)}
            aria-describedby={describedBy('targetAmount')}
            className={`${inputBase} ${inputBorder(errors.targetAmount)} w-full`}
          />
          <FieldError id="targetAmount-error" message={errors.targetAmount} />
        </div>

        <fieldset>
          <legend className={labelBase}>By when?</legend>
          <div className="flex flex-wrap gap-2">
            {options.map((o) => {
              const on = !customDeadline && deadline === o.date
              return (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setCustomDeadline(false)
                    setDeadline(o.date)
                  }}
                  className={`${chip} ${on ? chipOn : chipOff}`}
                >
                  {o.label}
                </button>
              )
            })}
            <button type="button" aria-pressed={customDeadline} onClick={() => setCustomDeadline(true)} className={`${chip} ${customDeadline ? chipOn : chipOff}`}>
              Pick a date
            </button>
          </div>
          {customDeadline && (
            <div className="mt-3">
              <label htmlFor="goal-deadline" className="sr-only">Deadline date</label>
              <input
                id="goal-deadline"
                type="date"
                value={deadline}
                min={today}
                max={maxDate}
                onChange={(e) => setDeadline(e.target.value)}
                aria-invalid={Boolean(errors.deadline)}
                aria-describedby={describedBy('deadline')}
                className={`${inputBase} ${inputBorder(errors.deadline)} w-52 text-base`}
              />
            </div>
          )}
          <FieldError id="deadline-error" message={errors.deadline} />
        </fieldset>

        {!editing && (
          <div>
            <label htmlFor="goal-starting" className={labelBase}>
              Already saved <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="goal-starting"
              inputMode="decimal"
              value={starting}
              onChange={(e) => setStarting(e.target.value)}
              placeholder="0"
              aria-invalid={Boolean(errors.startingAmount)}
              aria-describedby={describedBy('startingAmount')}
              className={`${inputBase} ${inputBorder(errors.startingAmount)} w-full`}
            />
            <FieldError id="startingAmount-error" message={errors.startingAmount} />
          </div>
        )}

        <div>
          <label htmlFor="goal-note" className={labelBase}>
            Note <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id="goal-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            rows={2}
            aria-invalid={Boolean(errors.note)}
            aria-describedby={describedBy('note')}
            className={`${inputBase} ${inputBorder(errors.note)} h-auto w-full py-3 text-base`}
          />
          <p className="mt-1 text-right text-sm text-muted">{note.length}/200</p>
          <FieldError id="note-error" message={errors.note} />
        </div>

        <Button type="submit" loading={saving} loadingText="Saving…">
          {editing ? 'Save changes' : 'Create goal'}
        </Button>
      </form>
    </Dialog>
  )
}
