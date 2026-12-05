import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/authContext.js'
import AuthLayout from '../components/layout/AuthLayout.jsx'
import Alert from '../components/ui/Alert.jsx'
import Button from '../components/ui/Button.jsx'
import PasswordField from '../components/ui/PasswordField.jsx'
import PhoneField from '../components/ui/PhoneField.jsx'
import { DEFAULT_COUNTRY, toE164 } from '../utils/phone.js'

function validate(phoneE164, phoneInput, password) {
  const errors = {}
  if (!phoneInput.trim()) errors.phone = 'Enter your phone number.'
  else if (!phoneE164) errors.phone = 'This phone number doesn’t look right. Check the country and number.'
  if (!password) errors.password = 'Enter your password.'
  return errors
}

const linkClass = 'font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-gold-400'

export default function LoginPage() {
  const [country, setCountry] = useState(DEFAULT_COUNTRY)
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const phoneE164 = toE164(phone, country)
    const errors = validate(phoneE164, phone, password)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      const user = await login(phoneE164, password)
      // Unfinished sign-up (no age group yet) resumes the questions first.
      navigate(user.ageGroup ? location.state?.from ?? '/home' : '/welcome', { replace: true })
    } catch (error) {
      setFieldErrors(error.fieldErrors ?? {})
      setFormError(error.message)
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <title>Log in · Paiso</title>
      <h1 className="text-3xl font-bold text-ink">Log in</h1>
      <p className="mt-2 text-lg text-muted">Welcome back. Enter your phone number and password.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
        {formError && <Alert>{formError}</Alert>}

        <PhoneField country={country} onCountryChange={setCountry} value={phone} onChange={setPhone} error={fieldErrors.phone} disabled={submitting} />

        <div>
          <PasswordField value={password} onChange={setPassword} error={fieldErrors.password} disabled={submitting} />
          <div className="mt-3 text-right">
            {/* shortcut: placeholder link, the forgot-password flow is a later step */}
            <Link to="/forgot-password" className={`text-base ${linkClass}`}>
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" loading={submitting} loadingText="Logging in…">
          Log in
        </Button>
      </form>

      <p className="mt-8 text-center text-base text-muted">
        New to Paiso?{' '}
        <Link to="/signup" className={linkClass}>
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}
