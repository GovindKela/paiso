import { useState } from 'react'
import { Text, View } from 'react-native'
import { useAuth } from '../auth/AuthContext'
import { Alert, BrandLogo, Button, Field, PasswordField, Screen } from '../components/ui'
import { makeStyles } from '../theme'
import { toE164 } from '../utils/format'

export default function LoginScreen({ navigation }) {
  const s = useStyles()
  const { signIn } = useAuth()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit() {
    setFormError('')
    const e164 = toE164(phone)
    const e = {}
    if (!phone.trim()) e.phone = 'Enter your phone number.'
    else if (!e164) e.phone = 'This phone number doesn’t look right. Check the number (start with + for other countries).'
    if (!password) e.password = 'Enter your password.'
    setErrors(e)
    if (Object.keys(e).length) return
    setSubmitting(true)
    try {
      await signIn(e164, password) // the navigator switches screens on its own
    } catch (err) {
      setErrors(err.fieldErrors ?? {})
      setFormError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <Screen contentStyle={s.content}>
      <BrandLogo />
      <View>
        <Text style={s.h1} accessibilityRole="header">Log in</Text>
        <Text style={s.lead}>Welcome back. Enter your phone number and password.</Text>
      </View>
      {formError ? <Alert>{formError}</Alert> : null}
      <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" placeholder="98765 43210" hint="India (+91) by default. For other countries start with +." error={errors.phone} />
      <PasswordField value={password} onChangeText={setPassword} error={errors.password} />
      <Button title="Log in" loading={submitting} loadingText="Logging in…" onPress={submit} />
      <Text style={s.footer}>
        New to Paiso?{' '}
        <Text style={s.link} onPress={() => navigation.navigate('Signup')} accessibilityRole="link">Create an account</Text>
      </Text>
    </Screen>
  )
}

export const useStyles = makeStyles((c) => ({
  content: { paddingTop: 32 },
  h1: { fontSize: 30, fontWeight: '700', color: c.ink },
  lead: { marginTop: 8, fontSize: 18, lineHeight: 26, color: c.muted },
  footer: { marginTop: 8, textAlign: 'center', fontSize: 17, color: c.muted },
  link: { fontWeight: '600', color: c.accent },
}))
