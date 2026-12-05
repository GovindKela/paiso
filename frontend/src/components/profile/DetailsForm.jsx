import { useState } from 'react'
import { updateProfile } from '../../api/profileApi.js'
import Alert from '../ui/Alert.jsx'
import Button from '../ui/Button.jsx'
import FieldError from '../ui/FieldError.jsx'
import { inputBase, inputBorder, labelBase } from '../ui/fieldStyles.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function DetailsForm({ profile, onSaved }) {
  const [fullName, setFullName] = useState(profile.fullName)
  const [email, setEmail] = useState(profile.email ?? '')
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState(null) // { type: 'success' | 'error', message }
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setStatus(null)
    const e = {}
    if (!fullName.trim()) e.fullName = 'Enter your name.'
    if (email.trim() && !EMAIL.test(email.trim())) e.email = 'Enter a valid email, like name@example.com.'
    setErrors(e)
    if (Object.keys(e).length > 0) return

    setSaving(true)
    try {
      onSaved(await updateProfile({ fullName: fullName.trim(), email: email.trim() || null }))
      setStatus({ type: 'success', message: 'Your details are saved.' })
    } catch (err) {
      setErrors(err.fieldErrors ?? {})
      setStatus({ type: 'error', message: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {status && <Alert variant={status.type}>{status.message}</Alert>}
      <div>
        <label htmlFor="profile-name" className={labelBase}>Full name</label>
        <input
          id="profile-name"
          autoComplete="name"
          value={fullName}
          maxLength={100}
          onChange={(e) => setFullName(e.target.value)}
          aria-invalid={Boolean(errors.fullName)}
          aria-describedby={errors.fullName ? 'fullName-error' : undefined}
          className={`${inputBase} ${inputBorder(errors.fullName)} w-full`}
        />
        <FieldError id="fullName-error" message={errors.fullName} />
      </div>
      <div>
        <label htmlFor="profile-email" className={labelBase}>
          Email <span className="font-normal text-muted">(optional)</span>
          {profile.email && !profile.emailVerified && (
            <span className="ml-2 rounded-full bg-warning/10 px-2 py-0.5 text-xs font-semibold text-warning">Not verified</span>
          )}
        </label>
        <input
          id="profile-email"
          type="email"
          autoComplete="email"
          value={email}
          maxLength={254}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'email-error' : undefined}
          className={`${inputBase} ${inputBorder(errors.email)} w-full`}
        />
        <FieldError id="email-error" message={errors.email} />
      </div>
      <div>
        <label htmlFor="profile-phone" className={labelBase}>Phone number</label>
        <input id="profile-phone" value={profile.phone} readOnly aria-describedby="phone-hint" className={`${inputBase} ${inputBorder(false)} w-full bg-paper text-muted`} />
        <p id="phone-hint" className="mt-2 text-sm text-muted">This is how you log in. Changing it isn’t available yet.</p>
      </div>
      <div className="sm:max-w-xs">
        <Button type="submit" loading={saving} loadingText="Saving…">Save details</Button>
      </div>
    </form>
  )
}
