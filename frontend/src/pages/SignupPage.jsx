import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { register } from '../api/authApi.js'
import { useAuth } from '../auth/authContext.js'
import AuthLayout from '../components/layout/AuthLayout.jsx'
import Alert from '../components/ui/Alert.jsx'
import Button from '../components/ui/Button.jsx'
import FieldError from '../components/ui/FieldError.jsx'
import { inputBase, inputBorder, labelBase } from '../components/ui/fieldStyles.js'
import PasswordField from '../components/ui/PasswordField.jsx'
import PhoneField from '../components/ui/PhoneField.jsx'
import { DEFAULT_COUNTRY, toE164 } from '../utils/phone.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Mirrors the server rule (ValidationPatterns.PASSWORD) for instant feedback.
const RULES = [
  { test: (p) => p.length >= 8 && p.length <= 72, label: '8 to 72 characters' },
  { test: (p) => /[A-Z]/.test(p) && /[a-z]/.test(p), label: 'Upper and lower case letters' },
  { test: (p) => /\d/.test(p), label: 'A number' },
  { test: (p) => /[^A-Za-z0-9]/.test(p), label: 'A symbol, like ! or @' },
]
const ASCII_ONLY = /^[\x20-\x7E]*$/
const linkClass = 'font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-gold-400'

/** Step 1 of sign-up: create the account and log in, then the questions continue at /welcome. */
export default function SignupPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [country, setCountry] = useState(DEFAULT_COUNTRY)
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function validate(phoneE164) {
    const e = {}
    if (!fullName.trim()) e.fullName = 'Enter your name.'
    if (!phone.trim()) e.phone = 'Enter your phone number.'
    else if (!phoneE164) e.phone = 'This phone number doesn’t look right. Check the country and number.'
    if (email.trim() && !EMAIL.test(email.trim())) e.email = 'Enter a valid email, like name@example.com.'
    if (!RULES.every((r) => r.test(password)) || !ASCII_ONLY.test(password)) e.password = 'Your password needs everything in the list below.'
    if (password !== confirm) e.confirm = 'Passwords don’t match.'
    if (!acceptedTerms) e.acceptedTerms = 'Please accept the Terms and Privacy Policy.'
    return e
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    const phoneE164 = toE164(phone, country)
    const e = validate(phoneE164)
    setErrors(e)
    if (Object.keys(e).length > 0) return

    setSubmitting(true)
    try {
      await register({ fullName: fullName.trim(), phone: phoneE164, email: email.trim() || null, password, acceptedTerms })
      await login(phoneE164, password)
      navigate('/welcome', { replace: true })
    } catch (err) {
      setErrors(err.fieldErrors ?? {})
      setFormError(err.message)
      setSubmitting(false)
    }
  }

  const describedBy = (field) => (errors[field] ? `${field}-error` : undefined)

  return (
    <AuthLayout>
      <title>Create account · Paiso</title>
      <h1 className="text-3xl font-bold text-ink">Create your account</h1>
      <p className="mt-2 text-lg text-muted">It takes about a minute. Then a few quick questions to set things up for you.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
        {formError && <Alert>{formError}</Alert>}

        <div>
          <label htmlFor="signup-name" className={labelBase}>Your name</label>
          <input
            id="signup-name"
            autoComplete="name"
            value={fullName}
            maxLength={100}
            onChange={(e) => setFullName(e.target.value)}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={describedBy('fullName')}
            className={`${inputBase} ${inputBorder(errors.fullName)} w-full`}
          />
          <FieldError id="fullName-error" message={errors.fullName} />
        </div>

        <PhoneField country={country} onCountryChange={setCountry} value={phone} onChange={setPhone} error={errors.phone} disabled={submitting} />

        <div>
          <label htmlFor="signup-email" className={labelBase}>
            Email <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            value={email}
            maxLength={254}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={describedBy('email')}
            className={`${inputBase} ${inputBorder(errors.email)} w-full`}
          />
          <FieldError id="email-error" message={errors.email} />
        </div>

        <div>
          <PasswordField id="password" label="Create a password" value={password} onChange={setPassword} error={errors.password} autoComplete="new-password" disabled={submitting} />
          <ul className="mt-3 space-y-1 text-sm" aria-label="Password needs">
            {RULES.map((r) => {
              const ok = r.test(password)
              return (
                <li key={r.label} className={ok ? 'text-success' : 'text-muted'}>
                  <span aria-hidden="true">{ok ? '✓' : '○'}</span> {r.label}
                  <span className="sr-only">{ok ? ' (done)' : ' (needed)'}</span>
                </li>
              )
            })}
          </ul>
        </div>

        <PasswordField id="confirm" label="Confirm password" value={confirm} onChange={setConfirm} error={errors.confirm} autoComplete="new-password" disabled={submitting} />

        <div>
          <label className="flex cursor-pointer items-start gap-3 text-base text-ink">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              aria-invalid={Boolean(errors.acceptedTerms)}
              aria-describedby={describedBy('acceptedTerms')}
              className="mt-1 size-5 shrink-0 accent-brand-700"
            />
            <span>
              I agree to the{' '}
              <Link to="/terms" target="_blank" rel="noopener" className={linkClass}>Terms</Link> and{' '}
              <Link to="/privacy" target="_blank" rel="noopener" className={linkClass}>Privacy Policy</Link>.
            </span>
          </label>
          <FieldError id="acceptedTerms-error" message={errors.acceptedTerms} />
        </div>

        <Button type="submit" loading={submitting} loadingText="Creating your account…">
          Create account
        </Button>
      </form>

      <p className="mt-8 text-center text-base text-muted">
        Already have an account?{' '}
        <Link to="/login" className={linkClass}>Log in</Link>
      </p>
    </AuthLayout>
  )
}
