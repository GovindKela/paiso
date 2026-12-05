import { useState } from 'react'
import { Image, Pressable, ScrollView, Text, View } from 'react-native'
import { launchImageLibrary } from 'react-native-image-picker'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { AppHeader, Avatar } from '../components/layout'
import { Alert, Button, ChoiceChips, Field, Icon, PasswordField, Section, SelectField, Sheet, Spinner } from '../components/ui'
import { AGE_GROUPS, INCOME_SOURCE_LABELS, incomeSourceOptions, PURPOSE_LABELS, purposeOptions, toggleIncomeSource, toggleValue } from '../data/onboarding'
import { useLoader } from '../hooks/useLoader'
import { makeStyles, useTheme } from '../theme'
import { parseAmount } from '../utils/format'
import SmsImportSection from './SmsImportSection'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])[\x20-\x7E]{8,72}$/

// The Profile list; each row opens its own screen (ProfileSection).
export const SECTIONS = [
  { key: 'details', title: 'Personal details', hint: 'Name, email, phone and about you', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0' },
  { key: 'money', title: 'Money settings', hint: 'Monthly income and currency', icon: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z' },
  { key: 'appearance', title: 'Appearance', hint: 'Light, dark or match this phone', icon: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z' },
  { key: 'security', title: 'Security', hint: 'Password, other devices and bank SMS import', icon: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z' },
]

/** Loads the profile; every save returns the fresh profile, mirrored into the session (name, photo, age). */
function useProfile() {
  const { updateUser } = useAuth()
  const { data: profile, setData, error, reload } = useLoader(() => api('/api/v1/profile'), [])
  function handleSaved(next) {
    setData(next)
    updateUser({ fullName: next.fullName, email: next.email, photoVersion: next.photoVersion, ageGroup: next.ageGroup })
  }
  return { profile, error, reload, handleSaved }
}

/** Profile tab: photo, the settings list, Log out, Delete account. */
export default function ProfileScreen({ navigation }) {
  const s = useStyles()
  const { c } = useTheme()
  const { signOut } = useAuth()
  const { profile, error, reload, handleSaved } = useProfile()

  return (
    <View style={s.flex}>
      <AppHeader />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {error ? <Alert action={{ label: 'Try again', onPress: reload }}>{error}</Alert> : null}
        {!profile && !error ? <Spinner label="Loading your profile" /> : null}
        {profile && (
          <>
            <PhotoSection profile={profile} onChange={handleSaved} />
            <View style={s.list}>
              {SECTIONS.map((sec, i) => (
                <Pressable
                  key={sec.key}
                  onPress={() => navigation.navigate('ProfileSection', { section: sec.key })}
                  accessibilityRole="button"
                  accessibilityLabel={`${sec.title}. ${sec.hint}`}
                  style={({ pressed }) => [s.listRow, i > 0 && s.rowDivider, pressed && s.rowPressed]}
                >
                  <View style={s.rowIcon}>
                    <Icon d={sec.icon} size={20} />
                  </View>
                  <View style={s.flex1}>
                    <Text style={s.rowTitle}>{sec.title}</Text>
                    <Text style={s.small} numberOfLines={1}>{sec.hint}</Text>
                  </View>
                  <Icon d="M9 6l6 6-6 6" size={20} color={c.muted} />
                </Pressable>
              ))}
            </View>
            <Button variant="outline" title="Log out" icon="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" onPress={signOut} style={s.stretch} />
            <Section title="Delete account" tone="danger">
              <DeleteAccountSection />
            </Section>
          </>
        )}
      </ScrollView>
    </View>
  )
}

/** One Profile setting on its own screen, with Back to the list. */
export function ProfileSectionScreen({ route, navigation }) {
  const s = useStyles()
  const { profile, error, reload, handleSaved } = useProfile()
  const current = SECTIONS.find((sec) => sec.key === route.params?.section) ?? SECTIONS[0]

  return (
    <View style={s.flex}>
      <AppHeader />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View>
          <Pressable onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('ProfileHome'))} accessibilityRole="button" accessibilityLabel="Back to Profile" hitSlop={8} style={s.back}>
            <Icon d="M15 6l-6 6 6 6" size={20} />
            <Text style={s.backText}>Profile</Text>
          </Pressable>
          <Text style={s.h1} accessibilityRole="header">{current.title}</Text>
        </View>
        {error ? <Alert action={{ label: 'Try again', onPress: reload }}>{error}</Alert> : null}
        {!profile && !error ? <Spinner label="Loading" /> : null}
        {profile && current.key === 'details' && (
          <>
            <Section title="Personal details">
              <DetailsForm profile={profile} onSaved={handleSaved} />
            </Section>
            <Section title="About you" description="Helps Paiso suggest what’s useful for you.">
              <AboutYouForm profile={profile} onSaved={handleSaved} />
            </Section>
          </>
        )}
        {profile && current.key === 'money' && (
          <Section title="Money settings" description="Used to work out Safe to spend and whether your goals fit your budget.">
            <MoneySettingsForm profile={profile} onSaved={handleSaved} />
          </Section>
        )}
        {current.key === 'appearance' && (
          <Section title="Appearance" description="Saved on this phone.">
            <AppearanceSetting />
          </Section>
        )}
        {current.key === 'security' && (
          <>
            <Section title="Password and devices">
              <SecuritySection />
            </Section>
            <Section title="Bank SMS import" description="Log transactions automatically from your bank’s text messages.">
              <SmsImportSection />
            </Section>
          </>
        )}
      </ScrollView>
    </View>
  )
}

const MAX_BYTES = 2 * 1024 * 1024
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

/** Avatar with Change / Remove; a picked photo is previewed before upload. */
function PhotoSection({ profile, onChange }) {
  const s = useStyles()
  const [preview, setPreview] = useState(null) // { uri, type, name }
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function pick() {
    setError('')
    const result = await launchImageLibrary({ mediaType: 'photo', maxWidth: 1024, maxHeight: 1024, quality: 0.85, selectionLimit: 1 })
    const asset = result.assets?.[0]
    if (result.didCancel || !asset) return
    if (result.errorCode) return setError('Couldn’t open your photos. Please try again.')
    if (!ACCEPTED.includes(asset.type)) return setError('Use a JPG, PNG or WebP image.')
    if (asset.fileSize > MAX_BYTES) return setError('Photos can be at most 2 MB.')
    setPreview({ uri: asset.uri, type: asset.type, name: asset.fileName ?? 'photo.jpg' })
  }

  async function save() {
    setBusy(true)
    try {
      const form = new FormData()
      form.append('photo', preview)
      onChange(await api('/api/v1/profile/photo', { method: 'PUT', body: form }))
      setPreview(null)
    } catch (e) {
      setError(e.message)
      setPreview(null)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    setError('')
    try {
      await api('/api/v1/profile/photo', { method: 'DELETE' })
      onChange({ ...profile, photoVersion: null })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={s.photo}>
      <Avatar name={profile.fullName} photoVersion={profile.photoVersion} size={96} />
      <Text style={s.name} numberOfLines={1} accessibilityRole="header">{profile.fullName}</Text>
      <Text style={s.mutedCenter}>
        {profile.phone}
        {profile.email ? ` · ${profile.email}` : ''}
      </Text>
      <View style={s.row}>
        <Button small variant="outline" title={profile.photoVersion ? 'Change photo' : 'Add photo'} disabled={busy} onPress={pick} />
        {profile.photoVersion ? <Button small variant="dangerPlain" title="Remove" disabled={busy} onPress={remove} /> : null}
      </View>
      {error ? <Alert>{error}</Alert> : null}
      {preview && (
        <Sheet title="New profile photo" onClose={() => setPreview(null)}>
          <Image source={{ uri: preview.uri }} style={s.previewImage} accessibilityLabel="Preview of your new profile photo" />
          <Text style={s.mutedCenter}>We’ll crop the centre of your photo into a circle.</Text>
          <Button title="Save photo" loading={busy} loadingText="Uploading…" onPress={save} />
        </Sheet>
      )}
    </View>
  )
}

function DetailsForm({ profile, onSaved }) {
  const s = useStyles()
  const [fullName, setFullName] = useState(profile.fullName)
  const [email, setEmail] = useState(profile.email ?? '')
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)

  async function submit() {
    setStatus(null)
    const e = {}
    if (!fullName.trim()) e.fullName = 'Enter your name.'
    if (email.trim() && !EMAIL.test(email.trim())) e.email = 'Enter a valid email, like name@example.com.'
    setErrors(e)
    if (Object.keys(e).length > 0) return
    setSaving(true)
    try {
      onSaved(await api('/api/v1/profile', { method: 'PUT', body: { fullName: fullName.trim(), email: email.trim() || null } }))
      setStatus({ type: 'success', message: 'Your details are saved.' })
    } catch (err) {
      setErrors(err.fieldErrors ?? {})
      setStatus({ type: 'error', message: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {status ? <Alert variant={status.type}>{status.message}</Alert> : null}
      <Field label="Full name" value={fullName} maxLength={100} onChangeText={setFullName} autoComplete="name" error={errors.fullName} />
      <View>
        <Field label="Email" optional value={email} maxLength={254} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={errors.email} />
        {profile.email && !profile.emailVerified ? <Text style={s.notVerified}>Not verified</Text> : null}
      </View>
      <Field label="Phone number" value={profile.phone} editable={false} hint="This is how you log in. Changing it isn’t available yet." />
      <Button small title="Save details" loading={saving} loadingText="Saving…" onPress={submit} />
    </>
  )
}

function AboutYouForm({ profile, onSaved }) {
  const [ageGroup, setAgeGroup] = useState(profile.ageGroup)
  const [purposes, setPurposes] = useState(profile.purposes ?? [])
  const [sources, setSources] = useState(profile.incomeSources ?? [])
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)

  async function submit() {
    setStatus(null)
    setSaving(true)
    try {
      onSaved(await api('/api/v1/profile/about', { method: 'PUT', body: { ageGroup, purposes, incomeSources: sources } }))
      setStatus({ type: 'success', message: 'Saved.' })
    } catch (err) {
      setStatus({ type: 'error', message: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {status ? <Alert variant={status.type}>{status.message}</Alert> : null}
      <ChoiceChips legend="Age group" multi={false} options={AGE_GROUPS.map((a) => ({ value: a.value, label: a.label }))} selected={ageGroup ? [ageGroup] : []} onToggle={setAgeGroup} />
      <ChoiceChips
        legend="What you use Paiso for"
        options={purposeOptions(ageGroup, purposes).map((p) => ({ value: p, label: PURPOSE_LABELS[p] }))}
        selected={purposes}
        onToggle={(p) => setPurposes((cur) => toggleValue(cur, p))}
      />
      <ChoiceChips
        legend="Where your money comes from"
        options={incomeSourceOptions(ageGroup, sources).map((x) => ({ value: x, label: INCOME_SOURCE_LABELS[x] }))}
        selected={sources}
        onToggle={(x) => setSources((cur) => toggleIncomeSource(cur, x))}
      />
      <Button small title="Save" loading={saving} loadingText="Saving…" onPress={submit} />
    </>
  )
}

function MoneySettingsForm({ profile, onSaved }) {
  const [income, setIncome] = useState(profile.monthlyIncome ?? '')
  const [error, setError] = useState('')
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)

  async function submit() {
    setStatus(null)
    const value = parseAmount(income)
    if (value === null) return setError('Enter an amount like 45000 (0 is fine).')
    if (Number(value) > 10_000_000) return setError('Income can be at most 1,00,00,000.')
    setError('')
    setSaving(true)
    try {
      onSaved(await api('/api/v1/profile/money', { method: 'PUT', body: { monthlyIncome: value, currency: 'INR' } }))
      setStatus({ type: 'success', message: 'Saved. Safe to spend and Goals now use this income.' })
    } catch (err) {
      setError(err.fieldErrors?.monthlyIncome ?? '')
      setStatus({ type: 'error', message: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {status ? <Alert variant={status.type}>{status.message}</Alert> : null}
      <Field label="Monthly income" value={income} onChangeText={setIncome} keyboardType="decimal-pad" hint="Pocket money, salary or pension: whatever comes in each month." error={error} />
      <SelectField label="Currency" value="INR" options={[{ value: 'INR', label: 'Indian Rupee (₹)' }]} onChange={() => {}} hint="More currencies are coming later." />
      <Button small title="Save money settings" loading={saving} loadingText="Saving…" onPress={submit} />
    </>
  )
}

const THEME_OPTIONS = [
  { value: 'system', label: 'System', hint: 'Match this phone' },
  { value: 'light', label: 'Light', hint: 'Always light' },
  { value: 'dark', label: 'Dark', hint: 'Always dark' },
]

function AppearanceSetting() {
  const s = useStyles()
  const { preference, setPreference } = useTheme()
  return (
    <View style={s.gap8} accessibilityRole="radiogroup">
      {THEME_OPTIONS.map((o) => (
        <Pressable key={o.value} onPress={() => setPreference(o.value)} accessibilityRole="radio" accessibilityState={{ selected: preference === o.value }} style={[s.option, preference === o.value && s.optionOn]}>
          <Text style={s.optionLabel}>{o.label}</Text>
          <Text style={s.small}>{o.hint}</Text>
        </Pressable>
      ))}
    </View>
  )
}

function SecuritySection() {
  const s = useStyles()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)
  const [sessions, setSessions] = useState({ busy: false, message: null })

  async function submit() {
    setStatus(null)
    const e = {}
    if (!current) e.currentPassword = 'Enter your current password.'
    if (!STRONG.test(next)) e.newPassword = '8-72 characters with an uppercase letter, a lowercase letter, a digit and a special character.'
    if (next !== confirm) e.confirm = 'Passwords don’t match.'
    setErrors(e)
    if (Object.keys(e).length > 0) return
    setSaving(true)
    try {
      await api('/api/v1/auth/password', { method: 'POST', body: { currentPassword: current, newPassword: next } })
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
      const { revoked } = await api('/api/v1/auth/sessions/logout-others', { method: 'POST' })
      setSessions({ busy: false, message: revoked === 0 ? 'No other devices were logged in.' : `Logged out of ${revoked} other session${revoked > 1 ? 's' : ''}.` })
    } catch (err) {
      setSessions({ busy: false, message: err.message })
    }
  }

  return (
    <>
      <Text style={s.h4}>Change password</Text>
      {status ? <Alert variant={status.type}>{status.message}</Alert> : null}
      <PasswordField label="Current password" value={current} onChangeText={setCurrent} error={errors.currentPassword} />
      <PasswordField label="New password" value={next} onChangeText={setNext} error={errors.newPassword} autoComplete="new-password" />
      <PasswordField label="Confirm new password" value={confirm} onChangeText={setConfirm} error={errors.confirm} autoComplete="new-password" />
      <Button small title="Change password" loading={saving} loadingText="Changing…" onPress={submit} />
      <View style={s.splitTop}>
        <Text style={s.h4}>Other devices</Text>
        <Text style={[s.muted, s.mt4]}>Lost a phone or used a shared computer? Log out everywhere except here.</Text>
        {sessions.message ? <View style={s.mt12}><Alert variant="success">{sessions.message}</Alert></View> : null}
        <Button small variant="outline" title={sessions.busy ? 'Logging out…' : 'Log out other devices'} disabled={sessions.busy} onPress={signOutOthers} style={s.mt16} />
      </View>
    </>
  )
}

function DeleteAccountSection() {
  const s = useStyles()
  const { signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState(false)

  function close() {
    setOpen(false)
    setPassword('')
    setConfirmation('')
    setErrors({})
    setFormError('')
  }

  async function submit() {
    setFormError('')
    const e = {}
    if (!password) e.password = 'Enter your password.'
    if (confirmation !== 'DELETE') e.confirmation = 'Type DELETE in capital letters.'
    setErrors(e)
    if (Object.keys(e).length > 0) return
    setDeleting(true)
    try {
      await api('/api/v1/auth/account', { method: 'DELETE', body: { password, confirmation } })
      await signOut()
    } catch (err) {
      setErrors(err.code === 'WRONG_PASSWORD' ? { password: err.message } : err.fieldErrors ?? {})
      setFormError(err.message)
      setDeleting(false)
    }
  }

  return (
    <>
      <Text style={s.body}>Permanently deletes your account, goals, saving history and photo. This can’t be undone.</Text>
      <Button small variant="danger" title="Delete my account" onPress={() => setOpen(true)} />
      {open && (
        <Sheet title="Delete your account?" onClose={close}>
          {formError ? <Alert>{formError}</Alert> : null}
          <Text style={s.body}>Everything in your Paiso account will be permanently deleted. This can’t be undone.</Text>
          <PasswordField label="Your password" value={password} onChangeText={setPassword} error={errors.password} />
          <Field label="Type DELETE to confirm" value={confirmation} onChangeText={setConfirmation} autoCapitalize="characters" autoComplete="off" error={errors.confirmation} />
          <Button variant="dangerFill" title={deleting ? 'Deleting…' : 'Delete everything'} disabled={deleting} onPress={submit} style={s.stretch} />
          <Button variant="outline" title="Keep my account" onPress={close} style={s.stretch} />
        </Sheet>
      )}
    </>
  )
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1, backgroundColor: c.paper },
  content: { padding: 20, gap: 24, paddingBottom: 32 },
  flex1: { flex: 1, minWidth: 0 },
  h1: { marginTop: 8, fontSize: 26, fontWeight: '700', color: c.ink },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingVertical: 4, paddingRight: 8 },
  backText: { fontSize: 17, fontWeight: '600', color: c.accent },
  list: { borderWidth: 1, borderColor: c.border, borderRadius: 16, backgroundColor: c.surface, overflow: 'hidden' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingVertical: 16 },
  rowDivider: { borderTopWidth: 1, borderTopColor: c.border },
  rowPressed: { backgroundColor: c.brand50 },
  rowIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.brand50 },
  rowTitle: { fontSize: 17, fontWeight: '600', color: c.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  gap8: { gap: 8 },
  mt4: { marginTop: 4 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  stretch: { alignSelf: 'stretch' },
  photo: { alignItems: 'center', gap: 8 },
  name: { marginTop: 8, fontSize: 26, fontWeight: '700', color: c.ink },
  mutedCenter: { fontSize: 16, color: c.muted, textAlign: 'center' },
  previewImage: { width: 192, height: 192, borderRadius: 96, alignSelf: 'center' },
  notVerified: { marginTop: 6, alignSelf: 'flex-start', fontSize: 12, fontWeight: '600', color: c.warning, backgroundColor: c.warningBg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  option: { borderWidth: 1, borderColor: c.borderStrong, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 },
  optionOn: { borderColor: c.brand600, backgroundColor: c.brand50 },
  optionLabel: { fontSize: 17, fontWeight: '600', color: c.ink },
  small: { fontSize: 14, color: c.muted },
  h4: { fontSize: 17, fontWeight: '700', color: c.ink },
  body: { fontSize: 17, lineHeight: 24, color: c.ink },
  muted: { fontSize: 16, lineHeight: 22, color: c.muted },
  splitTop: { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 24, marginTop: 8 },
}))
