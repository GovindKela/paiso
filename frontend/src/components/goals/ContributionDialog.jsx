import { useState } from 'react'
import { contributeToGoal } from '../../api/goalsApi.js'
import { formatMoney } from '../../utils/format.js'
import { parseAmount } from '../../utils/money.js'
import Alert from '../ui/Alert.jsx'
import Button from '../ui/Button.jsx'
import Dialog from '../ui/Dialog.jsx'
import FieldError from '../ui/FieldError.jsx'
import { inputBase, inputBorder, labelBase } from '../ui/fieldStyles.js'

/** Add money to, or withdraw money from, one goal. `mode` is 'ADD' or 'WITHDRAW'. */
export default function ContributionDialog({ goal, mode, currency, onClose, onSaved }) {
  const adding = mode === 'ADD'
  const max = adding ? goal.remainingAmount : goal.savedAmount
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    const value = parseAmount(amount)
    if (!value || Number(value) < 1) return setError('Enter an amount of at least 1.')
    if (Number(value) > Number(max)) {
      return setError(adding ? `You only need ${formatMoney(max, currency)} more.` : `You can withdraw at most ${formatMoney(max, currency)}.`)
    }
    setError('')
    setSaving(true)
    try {
      onSaved(await contributeToGoal(goal.id, mode, value))
    } catch (err) {
      setFormError(err.message)
      setSaving(false)
    }
  }

  return (
    <Dialog title={adding ? `Add money to ${goal.name}` : `Withdraw from ${goal.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && <Alert>{formError}</Alert>}
        <p className="text-base text-muted">
          Saved {formatMoney(goal.savedAmount, currency)} of {formatMoney(goal.targetAmount, currency)}.{' '}
          {adding ? `${formatMoney(goal.remainingAmount, currency)} to go.` : ''}
        </p>
        <div>
          <label htmlFor="contribution-amount" className={labelBase}>Amount</label>
          <div className="flex gap-2">
            <input
              id="contribution-amount"
              inputMode="decimal"
              data-autofocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'contribution-error' : undefined}
              className={`${inputBase} ${inputBorder(error)} min-w-0 flex-1`}
            />
            <button
              type="button"
              onClick={() => setAmount(max)}
              className="h-13 shrink-0 rounded-lg border border-ink/15 px-4 text-base font-semibold text-accent hover:border-brand-600 focus-visible:outline-3 focus-visible:outline-gold-400"
            >
              {adding ? 'All remaining' : 'All'}
            </button>
          </div>
          <FieldError id="contribution-error" message={error} />
        </div>
        <Button type="submit" loading={saving} loadingText="Saving…">
          {adding ? 'Add money' : 'Withdraw'}
        </Button>
      </form>
    </Dialog>
  )
}
