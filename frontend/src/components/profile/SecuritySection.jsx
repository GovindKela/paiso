import { useState } from 'react'
import { changePassword, logOutOtherDevices } from '../../api/profileApi.js'
import Alert from '../ui/Alert.jsx'
import Button from '../ui/Button.jsx'
import PasswordField from '../ui/PasswordField.jsx'

// Mirrors the server rule (ValidationPatterns.PASSWORD) for instant feedback.
const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])[\x20-\x7E]{8,72}$/

export default function SecuritySection() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)
  const [sessions, setSessions] = useState({ busy: false, message: null })

  async function submit(event) {
    event.preventDefault()
    setStatus(null)
    const e = {}
    if (!current) e.currentPassword = 'Enter your current password.'
    if (!STRONG.test(next)) e.newPassword = '8-72 characters with an uppercase letter, a lowercase letter, a digit and a special character.'
    if (next !== confirm) e.confirm = 'Passwords don’t match.'
    setErrors(e)
    if (Object.keys(e).length > 0) return

    setSaving(true)
    try {
      await changePassword({ currentPassword: current, newPassword: next })
      setCurrent('')
      setNext('')
      setConfirm('')
      setStatus({ type: 'success', message: 'Password changed. Other devices have been logged out.' })
    } catch (err) {
      const fieldErrors = { ...(err.fieldErrors ?? {}) }
      if (err.code === 'WRONG_PASSWORD') fieldErrors.currentPassword = err.message
      if (err.code === 'SAME_PASSWORD') fieldErrors.newPassword = err.message
      setErrors(fieldErrors)
      setStatus({ type: 'error', message: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function signOutOthers() {
    setSessions({ busy: true, message: null })
    try {
      const { revoked } = await logOutOtherDevices()
      setSessions({ busy: false, message: revoked === 0 ? 'No other devices were logged in.' : `Logged out of ${revoked} other session${revoked > 1 ? 's' : ''}.` })
    } catch (err) {
      setSessions({ busy: false, message: err.message })
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={submit} noValidate className="space-y-5">
        <h3 className="text-base font-bold text-ink">Change password</h3>
        {status && <Alert variant={status.type}>{status.message}</Alert>}
        <PasswordField id="currentPassword" label="Current password" value={current} onChange={setCurrent} error={errors.currentPassword} autoComplete="current-password" />
        <PasswordField id="newPassword" label="New password" value={next} onChange={setNext} error={errors.newPassword} autoComplete="new-password" />
        <PasswordField id="confirmPassword" label="Confirm new password" value={confirm} onChange={setConfirm} error={errors.confirm} autoComplete="new-password" />
        <div className="sm:max-w-xs">
          <Button type="submit" loading={saving} loadingText="Changing…">Change password</Button>
        </div>
      </form>

      <div className="border-t border-ink/10 pt-6">
        <h3 className="text-base font-bold text-ink">Other devices</h3>
        <p className="mt-1 text-base text-muted">Lost a phone or used a shared computer? Log out everywhere except here.</p>
        {sessions.message && <div className="mt-3"><Alert variant="success">{sessions.message}</Alert></div>}
        <button
          type="button"
          onClick={signOutOthers}
          disabled={sessions.busy}
          className="mt-4 h-11 rounded-lg border border-ink/15 px-4 text-base font-semibold text-accent hover:border-brand-600 focus-visible:outline-3 focus-visible:outline-gold-400 disabled:opacity-60"
        >
          {sessions.busy ? 'Logging out…' : 'Log out other devices'}
        </button>
      </div>
    </div>
  )
}
