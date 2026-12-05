import { useState } from 'react'
import { updateMoneySettings } from '../../api/profileApi.js'
import { parseAmount } from '../../utils/money.js'
import Alert from '../ui/Alert.jsx'
import Button from '../ui/Button.jsx'
import FieldError from '../ui/FieldError.jsx'
import { inputBase, inputBorder, labelBase } from '../ui/fieldStyles.js'

export default function MoneySettingsForm({ profile, onSaved }) {
  const [income, setIncome] = useState(profile.monthlyIncome ?? '') // null = not set yet
  const [error, setError] = useState('')
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setStatus(null)
    const value = parseAmount(income)
    if (value === null) return setError('Enter an amount like 45000 (0 is fine).')
    if (Number(value) > 10_000_000) return setError('Income can be at most 1,00,00,000.')
    setError('')
    setSaving(true)
    try {
      onSaved(await updateMoneySettings({ monthlyIncome: value, currency: 'INR' }))
      setStatus({ type: 'success', message: 'Saved. Safe to spend and Goals now use this income.' })
    } catch (err) {
      setError(err.fieldErrors?.monthlyIncome ?? '')
      setStatus({ type: 'error', message: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {status && <Alert variant={status.type}>{status.message}</Alert>}
      <div>
        <label htmlFor="profile-income" className={labelBase}>Monthly income</label>
        <input
          id="profile-income"
          inputMode="decimal"
          value={income}
          onChange={(e) => setIncome(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'income-error income-hint' : 'income-hint'}
          className={`${inputBase} ${inputBorder(error)} w-full`}
        />
        <p id="income-hint" className="mt-2 text-sm text-muted">Pocket money, salary or pension: whatever comes in each month.</p>
        <FieldError id="income-error" message={error} />
      </div>
      <div>
        <label htmlFor="profile-currency" className={labelBase}>Currency</label>
        <select id="profile-currency" value="INR" disabled aria-describedby="currency-hint" className={`${inputBase} ${inputBorder(false)} w-full text-base disabled:opacity-80`}>
          <option value="INR">Indian Rupee (₹)</option>
        </select>
        <p id="currency-hint" className="mt-2 text-sm text-muted">More currencies are coming later.</p>
      </div>
      <div className="sm:max-w-xs">
        <Button type="submit" loading={saving} loadingText="Saving…">Save money settings</Button>
      </div>
    </form>
  )
}
