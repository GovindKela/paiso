import { useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import { register } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Alert, BrandLogo, Button, Field, FieldError, Icon, PasswordField, Screen } from '../components/ui'
import { WEB_BASE } from '../config'
import { makeStyles } from '../theme'
import { toE164 } from '../utils/format'
import { useStyles as useAuthStyles } from './LoginScreen'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Mirrors the server rule (ValidationPatterns.PASSWORD) for instant feedback.
const RULES = [
  { test: (p) => p.length >= 8 && p.length <= 72, label: '8 to 72 characters' },
  { test: (p) => /[A-Z]/.test(p) && /[a-z]/.test(p), label: 'Upper and lower case letters' },
  { test: (p) => /\d/.test(p), label: 'A number' },
  { test: (p) => /[^A-Za-z0-9]/.test(p), label: 'A symbol, like ! or @' },
]
const ASCII_ONLY = /^[\x20-\x7E]*$/

/** Step 1 of sign-up: create the account and log in; the questions follow. */
export default function SignupScreen({ navigation }) {
  const a = useAuthStyles()
  const s = useStyles()
  const { signIn } = useAuth()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit() {
    setFormError('')
    const e164 = toE164(phone)
    const e = {}
    if (!fullName.trim()) e.fullName = 'Enter your name.'
    if (!phone.trim()) e.phone = 'Enter your phone number.'
    else if (!e164) e.phone = 'This phone number doesn’t look right. Check the number (start with + for other countries).'
    if (email.trim() && !EMAIL.test(email.trim())) e.email = 'Enter a valid email, like name@example.com.'
    if (!RULES.every((r) => r.test(password)) || !ASCII_ONLY.test(password)) e.password = 'Your password needs everything in the list below.'
    if (password !== confirm) e.confirm = 'Passwords don’t match.'
    if (!acceptedTerms) e.acceptedTerms = 'Please accept the Terms and Privacy Policy.'
    setErrors(e)
    if (Object.keys(e).length) return
    setSubmitting(true)
    try {
      await register({ fullName: fullName.trim(), phone: e164, email: email.trim() || null, password, acceptedTerms: true })
      await signIn(e164, password) // no age group yet, so the app continues to the sign-up questions
    } catch (err) {
      setErrors(err.fieldErrors ?? {})
      setFormError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <Screen contentStyle={a.content}>
      <BrandLogo />
      <View>
        <Text style={a.h1} accessibilityRole="header">Create your account</Text>
        <Text style={a.lead}>It takes about a minute. Then a few quick questions to set things up for you.</Text>
      </View>
      {formError ? <Alert>{formError}</Alert> : null}
      <Field label="Your name" value={fullName} maxLength={100} onChangeText={setFullName} autoComplete="name" error={errors.fullName} />
      <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" placeholder="98765 43210" hint="India (+91) by default. For other countries start with +." error={errors.phone} />
      <Field label="Email" optional value={email} maxLength={254} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={errors.email} />
      <View>
        <PasswordField label="Create a password" value={password} onChangeText={setPassword} error={errors.password} autoComplete="new-password" />
        <View style={s.rules} accessibilityLabel="Password needs">
          {RULES.map((r) => {
            const ok = r.test(password)
            return (
              <Text key={r.label} style={[s.rule, ok && s.ruleOk]} accessibilityLabel={`${r.label}${ok ? ' (done)' : ' (needed)'}`}>
                {ok ? '✓' : '○'} {r.label}
              </Text>
            )
          })}
        </View>
      </View>
      <PasswordField label="Confirm password" value={confirm} onChangeText={setConfirm} error={errors.confirm} autoComplete="new-password" />
      <View>
        <Pressable onPress={() => setAcceptedTerms((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: acceptedTerms }} accessibilityLabel="I agree to the Terms and Privacy Policy" style={s.checkRow}>
          <View style={[s.checkbox, acceptedTerms && s.checkboxOn]}>{acceptedTerms ? <Icon d="M5 12l5 5 9-10" size={16} color="#fff" strokeWidth={3} /> : null}</View>
          <Text style={s.checkText}>
            I agree to the{' '}
            <Text style={a.link} onPress={() => Linking.openURL(`${WEB_BASE}/terms`)}>Terms</Text> and{' '}
            <Text style={a.link} onPress={() => Linking.openURL(`${WEB_BASE}/privacy`)}>Privacy Policy</Text>.
          </Text>
        </Pressable>
        <FieldError message={errors.acceptedTerms} />
      </View>
      <Button title="Create account" loading={submitting} loadingText="Creating your account…" onPress={submit} />
      <Text style={a.footer}>
        Already have an account?{' '}
        <Text style={a.link} onPress={() => navigation.navigate('Login')} accessibilityRole="link">Log in</Text>
      </Text>
    </Screen>
  )
}

const useStyles = makeStyles((c) => ({
  rules: { marginTop: 12, gap: 4 },
  rule: { fontSize: 14, color: c.muted },
  ruleOk: { color: c.success },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  checkbox: { marginTop: 2, width: 22, height: 22, borderRadius: 4, borderWidth: 2, borderColor: c.inputBorder, alignItems: 'center', justifyContent: 'center' },
  checkboxOn: { backgroundColor: c.brand700, borderColor: c.brand700 },
  checkText: { flex: 1, fontSize: 17, lineHeight: 24, color: c.ink },
}))
