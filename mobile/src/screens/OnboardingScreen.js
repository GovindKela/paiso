import { useEffect, useState } from 'react'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { api, withTz } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Alert, BrandLogo, Button, ChoiceChips, Chip, Icon, SelectField, Tile } from '../components/ui'
import { fixedQuickPicks } from '../data/fixedOptions'
import { AGE_GROUPS, INCOME_SOURCE_LABELS, incomeSourceOptions, NO_INCOME, PURPOSE_LABELS, purposeOptions, toggleIncomeSource, toggleValue } from '../data/onboarding'
import { smsSupported } from '../sms/smsSync'
import { makeStyles, useTheme } from '../theme'
import { firstName, formatMoney, parseAmount } from '../utils/format'
import SmsImportSetup from './SmsImportSetup'

// The website's five steps, plus bank-SMS import on Android phones.
const STEPS = ['age', 'purposes', 'sources', 'income', 'fixed', ...(smsSupported ? ['sms'] : [])]
const DUE_OPTIONS = [{ value: '', label: 'Due: any day' }, ...Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: `Day ${i + 1}` }))]
let rowKey = 0

/**
 * Sign-up questions, one per screen. Each answer is saved as soon as the user moves on, so leaving
 * midway loses nothing. Only age group is required; the rest can be skipped and filled in Profile.
 */
export default function OnboardingScreen() {
  const s = useStyles()
  const { c } = useTheme()
  const { user, updateUser, signOut } = useAuth()
  const [step, setStep] = useState('age')
  const [ageGroup, setAgeGroup] = useState(user.ageGroup ?? null)
  const [purposes, setPurposes] = useState([])
  const [sources, setSources] = useState([])
  const [income, setIncome] = useState('')
  const [savedIncome, setSavedIncome] = useState(null)
  const [fixedRows, setFixedRows] = useState([])
  const [savedFixedTotal, setSavedFixedTotal] = useState(0)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [daysLeft] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1
  })

  // Returning mid-way: prefill answers already saved, so "Skip" never wipes them.
  useEffect(() => {
    let active = true
    api('/api/v1/profile')
      .then((p) => {
        if (!active) return
        if (p.ageGroup) setAgeGroup(p.ageGroup)
        setPurposes(p.purposes ?? [])
        setSources(p.incomeSources ?? [])
        if (p.monthlyIncome !== null) setIncome(p.monthlyIncome)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const stepNumber = STEPS.indexOf(step) + 1
  const nextAfter = (current) => STEPS[STEPS.indexOf(current) + 1] ?? 'done'

  async function save(action) {
    setSaving(true)
    setError('')
    try {
      await action()
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setSaving(false)
    }
  }

  const saveAbout = (next) => api('/api/v1/profile/about', { method: 'PUT', body: { ageGroup, purposes, incomeSources: sources, ...next } })
  const saveIncome = (value) => api('/api/v1/profile/money', { method: 'PUT', body: { monthlyIncome: value, currency: 'INR' } })

  async function nextFromAge() {
    if (!ageGroup) return setError('Choose your age group to continue.')
    if (await save(() => saveAbout({ ageGroup }))) setStep('purposes')
  }

  async function nextFromPurposes(skip) {
    if (skip) return setStep('sources')
    if (await save(() => saveAbout({ purposes }))) setStep('sources')
  }

  async function nextFromSources(skip) {
    if (skip) return setStep('income')
    const chosen = sources
    const ok = await save(async () => {
      await saveAbout({ incomeSources: chosen })
      if (chosen.includes(NO_INCOME)) await saveIncome('0') // "No income right now" answers the income question too
    })
    if (!ok) return
    if (chosen.includes(NO_INCOME)) {
      setSavedIncome('0')
      setStep(nextAfter('fixed'))
    } else {
      setStep('income')
    }
  }

  async function nextFromIncome(skip) {
    if (skip) return setStep('fixed')
    const value = parseAmount(income)
    if (value === null) return setError('Enter an amount like 15000, or skip for now.')
    if (Number(value) > 10_000_000) return setError('Income can be at most 1,00,00,000.')
    if (await save(() => saveIncome(value))) {
      setSavedIncome(value)
      setStep('fixed')
    }
  }

  function addFixedRow(pick) {
    if (pick && fixedRows.some((r) => r.name === pick.name)) return
    setFixedRows((rows) => [...rows, { key: ++rowKey, name: pick?.name ?? '', category: pick?.category ?? 'OTHER', amount: '', dueDay: '' }])
  }
  const updateFixedRow = (key, changes) => setFixedRows((rows) => rows.map((r) => (r.key === key ? { ...r, ...changes } : r)))

  async function nextFromFixed(skip) {
    if (skip) return setStep(nextAfter('fixed'))
    const rows = fixedRows.filter((r) => r.name.trim() || r.amount.trim())
    for (const r of rows) {
      const value = parseAmount(r.amount)
      if (!r.name.trim()) return setError('Give each fixed expense a name.')
      if (!value || Number(value) < 1) return setError(`Enter the monthly amount for ${r.name.trim()}.`)
    }
    const ok = await save(async () => {
      for (const r of rows) {
        await api(withTz('/api/v1/fixed-expenses'), { method: 'POST', body: { name: r.name.trim(), category: r.category, amount: parseAmount(r.amount), dueDay: r.dueDay ? Number(r.dueDay) : null } })
      }
    })
    if (ok) {
      setSavedFixedTotal(rows.reduce((sum, r) => sum + Number(parseAmount(r.amount)), 0))
      setFixedRows([])
      setStep(nextAfter('fixed'))
    }
  }

  function back() {
    setError('')
    setStep(STEPS[Math.max(0, STEPS.indexOf(step) - 1)])
  }

  // Rounded down to the paisa, like the server, so this matches Home's Safe to spend.
  const monthlyLeft = savedIncome === null ? null : Math.max(0, Number(savedIncome) - savedFixedTotal)
  const dailyBudget = monthlyLeft === null ? null : (Math.floor((monthlyLeft * 100) / daysLeft) / 100).toFixed(2)

  return (
    <SafeAreaView style={s.screen} edges={['top', 'bottom']}>
      <View style={s.header}>
        <BrandLogo />
        <View style={s.headerRight}>
          {step !== 'done' ? <Text style={s.muted}>Step {stepNumber} of {STEPS.length}</Text> : null}
          <Pressable onPress={signOut} accessibilityRole="button" style={s.logout}>
            <Text style={s.logoutText}>Log out</Text>
          </Pressable>
        </View>
      </View>
      {step !== 'done' && (
        <View style={s.progressTrack} accessibilityRole="progressbar" accessibilityLabel="Sign-up progress" accessibilityValue={{ min: 1, max: STEPS.length, now: stepNumber }}>
          <View style={[s.progressFill, { width: `${(stepNumber / STEPS.length) * 100}%` }]} />
        </View>
      )}

      <ScrollView contentContainerStyle={s.main} keyboardShouldPersistTaps="handled">
        {error ? <Alert>{error}</Alert> : null}

        {step === 'age' && (
          <>
            <Heading title={`Hi ${firstName(user.fullName)}! How old are you?`} lead="We’ll keep Paiso simple and suited to you. You can change this later." />
            <View style={s.gap12} accessibilityRole="radiogroup">
              {AGE_GROUPS.map((a) => (
                <Tile key={a.value} label={a.label} hint={a.hint} selected={ageGroup === a.value} onPress={() => setAgeGroup(a.value)} style={s.ageTile} />
              ))}
            </View>
            <Button title="Continue" loading={saving} loadingText="Saving…" onPress={nextFromAge} />
          </>
        )}

        {step === 'purposes' && (
          <>
            <Heading title="What brings you to Paiso?" lead="Pick as many as you like." />
            <ChoiceChips options={purposeOptions(ageGroup, purposes).map((p) => ({ value: p, label: PURPOSE_LABELS[p] }))} selected={purposes} onToggle={(p) => setPurposes((cur) => toggleValue(cur, p))} />
            <StepButtons onBack={back} onNext={() => nextFromPurposes(false)} onSkip={() => nextFromPurposes(true)} canContinue={purposes.length > 0} saving={saving} />
          </>
        )}

        {step === 'sources' && (
          <>
            <Heading title="Where does your money come from?" lead="Choose all that apply." />
            <ChoiceChips options={incomeSourceOptions(ageGroup, sources).map((x) => ({ value: x, label: INCOME_SOURCE_LABELS[x] }))} selected={sources} onToggle={(x) => setSources((cur) => toggleIncomeSource(cur, x))} />
            <StepButtons onBack={back} onNext={() => nextFromSources(false)} onSkip={() => nextFromSources(true)} canContinue={sources.length > 0} saving={saving} />
          </>
        )}

        {step === 'income' && (
          <>
            <Heading title="About how much comes in each month?" lead="A rough number is fine. It’s used to work out how much is safe to spend each day." />
            <View>
              <Text style={s.rupee}>₹</Text>
              <TextInput
                value={income}
                onChangeText={setIncome}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={c.muted}
                autoFocus
                accessibilityLabel="Monthly income in rupees"
                style={[s.incomeInput, error && s.inputError]}
              />
            </View>
            <StepButtons onBack={back} onNext={() => nextFromIncome(false)} onSkip={() => nextFromIncome(true)} canContinue={income.trim() !== ''} saving={saving} />
          </>
        )}

        {step === 'fixed' && (
          <>
            <Heading title="Any fixed costs every month?" lead="Rent, bills, EMIs or fees. We set them aside first, so what’s “safe to spend” really is." />
            <View style={s.wrap}>
              {fixedQuickPicks(ageGroup).map((p) => {
                const added = fixedRows.some((r) => r.name === p.name)
                return <Chip key={p.name} size="lg" label={`${added ? '✓' : '+'} ${p.name}`} selected={added} disabled={added} onPress={() => addFixedRow(p)} />
              })}
            </View>
            {fixedRows.map((r) => (
              <View key={r.key} style={s.fixedRow}>
                <TextInput value={r.name} maxLength={60} placeholder="Name" placeholderTextColor={c.muted} onChangeText={(v) => updateFixedRow(r.key, { name: v })} accessibilityLabel="Name" style={s.input} />
                <View style={s.fixedPair}>
                  <TextInput
                    value={r.amount}
                    keyboardType="decimal-pad"
                    placeholder="₹ Amount"
                    placeholderTextColor={c.muted}
                    onChangeText={(v) => updateFixedRow(r.key, { amount: v })}
                    accessibilityLabel={`Monthly amount for ${r.name || 'this expense'}`}
                    style={[s.input, s.flex1]}
                  />
                  <View style={s.flex1}>
                    <SelectField label="" value={r.dueDay} options={DUE_OPTIONS} onChange={(v) => updateFixedRow(r.key, { dueDay: v })} />
                  </View>
                </View>
                <Button small variant="dangerPlain" title="Remove" accessibilityLabel={`Remove ${r.name || 'this expense'}`} onPress={() => setFixedRows((rows) => rows.filter((x) => x.key !== r.key))} />
              </View>
            ))}
            <Pressable onPress={() => addFixedRow(null)} accessibilityRole="button" style={s.addMore}>
              <Text style={s.addMoreText}>+ Add something else</Text>
            </Pressable>
            <StepButtons onBack={back} onNext={() => nextFromFixed(false)} onSkip={() => nextFromFixed(true)} canContinue={fixedRows.length > 0} saving={saving} nextLabel={smsSupported ? 'Continue' : 'Finish'} />
          </>
        )}

        {step === 'sms' && (
          <>
            <Heading title="Log transactions automatically?" lead="Paiso can read your bank’s SMS alerts and add transactions for you." />
            <SmsImportSetup onDone={() => setStep('done')} onSkip={() => setStep('done')} />
            <Button variant="quiet" title="Back" onPress={back} />
          </>
        )}

        {step === 'done' && (
          <View style={s.done}>
            <View style={s.doneIcon}>
              <Icon d="M5 12l5 5 9-10" size={40} color={c.success} strokeWidth={2.4} />
            </View>
            <Text style={[s.h1, s.center]} accessibilityRole="header">You’re all set, {firstName(user.fullName)}!</Text>
            {dailyBudget !== null ? (
              <Text style={[s.lead, s.center]}>
                After fixed expenses, you have about <Text style={s.strong}>{formatMoney(String(monthlyLeft))}</Text> to spend this month (around {formatMoney(dailyBudget)} a day). Add goals and it adjusts for you.
              </Text>
            ) : (
              <Text style={[s.lead, s.center]}>You can add your monthly income any time in Profile to see how much is safe to spend each day.</Text>
            )}
            <Button title="Go to Home" onPress={() => updateUser({ ageGroup })} style={s.stretch} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function Heading({ title, lead }) {
  const s = useStyles()
  return (
    <View>
      <Text style={s.h1} accessibilityRole="header">{title}</Text>
      <Text style={[s.lead, s.mt8]}>{lead}</Text>
    </View>
  )
}

function StepButtons({ onBack, onNext, onSkip, canContinue, saving, nextLabel = 'Continue' }) {
  const s = useStyles()
  return (
    <View style={s.gap12}>
      <Button title={nextLabel} disabled={!canContinue} loading={saving} loadingText="Saving…" onPress={onNext} />
      <View style={s.split}>
        <Button variant="quiet" title="Back" disabled={saving} onPress={onBack} />
        <Button variant="quiet" title="Skip for now" disabled={saving} onPress={onSkip} />
      </View>
    </View>
  )
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.paper },
  flex1: { flex: 1 },
  center: { textAlign: 'center' },
  stretch: { alignSelf: 'stretch' },
  mt8: { marginTop: 8 },
  gap12: { gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  split: { flexDirection: 'row', justifyContent: 'space-between' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  muted: { fontSize: 16, color: c.muted },
  logout: { paddingHorizontal: 8, paddingVertical: 4 },
  logoutText: { fontSize: 16, fontWeight: '600', color: c.accent },
  progressTrack: { marginHorizontal: 20, height: 8, borderRadius: 4, backgroundColor: c.brand100, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: c.brand600 },
  main: { padding: 20, paddingTop: 32, gap: 24, paddingBottom: 48 },
  h1: { fontSize: 30, fontWeight: '700', color: c.ink },
  lead: { fontSize: 18, lineHeight: 26, color: c.muted },
  strong: { fontWeight: '700', color: c.ink },
  ageTile: { paddingHorizontal: 20, paddingVertical: 14 },
  rupee: { position: 'absolute', left: 16, top: 0, bottom: 0, textAlignVertical: 'center', fontSize: 24, fontWeight: '700', color: c.muted, zIndex: 1 },
  incomeInput: { height: 56, borderWidth: 1, borderColor: c.inputBorder, borderRadius: 10, backgroundColor: c.surface, paddingLeft: 40, paddingRight: 16, fontSize: 24, fontWeight: '700', color: c.ink },
  inputError: { borderColor: c.danger },
  input: { height: 52, borderWidth: 1, borderColor: c.inputBorder, borderRadius: 10, backgroundColor: c.surface, paddingHorizontal: 16, fontSize: 17, color: c.ink },
  fixedRow: { gap: 8, borderWidth: 1, borderColor: c.border, borderRadius: 12, backgroundColor: c.surface, padding: 12 },
  fixedPair: { flexDirection: 'row', gap: 8 },
  addMore: { alignSelf: 'flex-start', paddingVertical: 8 },
  addMoreText: { fontSize: 17, fontWeight: '600', color: c.accent },
  done: { alignItems: 'center', gap: 24 },
  doneIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: c.successBg, alignItems: 'center', justifyContent: 'center' },
}))
