import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { createFixedExpense } from '../api/fixedExpensesApi.js'
import { getProfile, updateAbout, updateMoneySettings } from '../api/profileApi.js'
import { useAuth } from '../auth/authContext.js'
import BrandLogo from '../components/BrandLogo.jsx'
import Alert from '../components/ui/Alert.jsx'
import Button from '../components/ui/Button.jsx'
import ChoiceChips from '../components/ui/ChoiceChips.jsx'
import { inputBase, inputBorder } from '../components/ui/fieldStyles.js'
import {
  AGE_GROUPS,
  INCOME_SOURCE_LABELS,
  incomeSourceOptions,
  NO_INCOME,
  PURPOSE_LABELS,
  purposeOptions,
  toggleIncomeSource,
  toggleValue,
} from '../onboarding/options.js'
import { fixedQuickPicks } from '../components/fixed/fixedExpenseOptions.js'
import { firstName, formatMoney } from '../utils/format.js'
import { parseAmount } from '../utils/money.js'

const STEPS = ['age', 'purposes', 'sources', 'income', 'fixed']
const secondaryButton =
  'h-13 rounded-lg px-5 text-lg font-semibold text-muted hover:bg-brand-50 hover:text-ink focus-visible:outline-3 focus-visible:outline-gold-400'

/**
 * Sign-up questions, one per screen. Each answer is saved as soon as the user moves on, so leaving
 * midway loses nothing. Only age group is required; the rest can be skipped and filled in Profile.
 */
export default function OnboardingPage() {
  const { user, updateUser, logout } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState('age')
  const [ageGroup, setAgeGroup] = useState(user.ageGroup ?? null)
  const [purposes, setPurposes] = useState([])
  const [sources, setSources] = useState([])
  const [income, setIncome] = useState('')
  const [savedIncome, setSavedIncome] = useState(null)
  const [fixedRows, setFixedRows] = useState([]) // [{ key, name, category, amount, dueDay }]
  const [savedFixedTotal, setSavedFixedTotal] = useState(0)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  // Days left this month including today: the server splits what's left over these (BudgetService).
  const [daysLeft] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1
  })

  // Returning mid-way (reload, came back later): prefill answers already saved, so "Skip" never wipes them.
  useEffect(() => {
    let active = true
    getProfile()
      .then((p) => {
        if (!active) return
        if (p.ageGroup) setAgeGroup(p.ageGroup)
        setPurposes(p.purposes ?? [])
        setSources(p.incomeSources ?? [])
        if (p.monthlyIncome !== null) setIncome(p.monthlyIncome)
      })
      .catch(() => {}) // prefill is a convenience; the steps still work without it
    return () => {
      active = false
    }
  }, [])

  const stepNumber = STEPS.indexOf(step) + 1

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

  const saveAbout = (next) => updateAbout({ ageGroup, purposes, incomeSources: sources, ...next })

  async function nextFromAge() {
    if (!ageGroup) return setError('Choose your age group to continue.')
    if (await save(() => saveAbout({ ageGroup }))) {
      updateUser({ ageGroup }) // the app now lets this user past the onboarding guard
      setStep('purposes')
    }
  }

  // "Skip for now" moves on without saving, so it never clears an earlier answer.
  async function nextFromPurposes(skip) {
    if (skip) return setStep('sources')
    if (await save(() => saveAbout({ purposes }))) setStep('sources')
  }

  async function nextFromSources(skip) {
    if (skip) return setStep('income')
    const chosen = sources
    const ok = await save(async () => {
      await saveAbout({ incomeSources: chosen })
      // "No income right now" answers the income question too.
      if (chosen.includes(NO_INCOME)) await updateMoneySettings({ monthlyIncome: '0', currency: 'INR' })
    })
    if (!ok) return
    if (chosen.includes(NO_INCOME)) {
      setSavedIncome('0')
      setStep('done')
    } else {
      setStep('income')
    }
  }

  async function nextFromIncome(skip) {
    if (skip) return setStep('fixed')
    const value = parseAmount(income)
    if (value === null) return setError('Enter an amount like 15000, or skip for now.')
    if (Number(value) > 10_000_000) return setError('Income can be at most 1,00,00,000.')
    if (await save(() => updateMoneySettings({ monthlyIncome: value, currency: 'INR' }))) {
      setSavedIncome(value)
      setStep('fixed')
    }
  }

  function addFixedRow(pick) {
    if (pick && fixedRows.some((r) => r.name === pick.name)) return
    setFixedRows((rows) => [...rows, { key: crypto.randomUUID(), name: pick?.name ?? '', category: pick?.category ?? 'OTHER', amount: '', dueDay: '' }])
  }

  const updateFixedRow = (key, changes) => setFixedRows((rows) => rows.map((r) => (r.key === key ? { ...r, ...changes } : r)))

  async function nextFromFixed(skip) {
    if (skip) return setStep('done')
    const rows = fixedRows.filter((r) => r.name.trim() || r.amount.trim())
    for (const r of rows) {
      const value = parseAmount(r.amount)
      if (!r.name.trim()) return setError('Give each fixed expense a name.')
      if (!value || Number(value) < 1) return setError(`Enter the monthly amount for ${r.name.trim()}.`)
    }
    const ok = await save(async () => {
      for (const r of rows) {
        await createFixedExpense({ name: r.name.trim(), category: r.category, amount: parseAmount(r.amount), dueDay: r.dueDay ? Number(r.dueDay) : null })
      }
    })
    if (ok) {
      setSavedFixedTotal(rows.reduce((sum, r) => sum + Number(parseAmount(r.amount)), 0))
      setFixedRows([])
      setStep('done')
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
    <div className="flex min-h-svh flex-col">
      <title>Getting started · Paiso</title>
      <header className="mx-auto flex w-full max-w-xl items-center justify-between px-5 py-5">
        <BrandLogo />
        <div className="flex items-center gap-4">
          {step !== 'done' && <span className="text-base text-muted">Step {stepNumber} of {STEPS.length}</span>}
          {/* Answers are saved as you go; logging out here is safe (e.g. on a shared device). */}
          <button type="button" onClick={logout} className="rounded-lg px-2 py-1 text-base font-semibold text-accent hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-gold-400">
            Log out
          </button>
        </div>
      </header>

      {step !== 'done' && (
        <div className="mx-auto w-full max-w-xl px-5">
          <div role="progressbar" aria-label="Sign-up progress" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={stepNumber} className="h-2 overflow-hidden rounded-full bg-brand-100">
            <div className="h-full rounded-full bg-brand-600 transition-[width] duration-300" style={{ width: `${(stepNumber / STEPS.length) * 100}%` }} />
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-xl flex-1 px-5 py-10">
        {error && <div className="mb-6"><Alert>{error}</Alert></div>}

        {step === 'age' && (
          <section aria-labelledby="age-heading" className="space-y-6">
            <div>
              <h1 id="age-heading" className="text-3xl font-bold text-ink">Hi {firstName(user.fullName)}! How old are you?</h1>
              <p className="mt-2 text-lg text-muted">We’ll keep Paiso simple and suited to you. You can change this later.</p>
            </div>
            <fieldset>
              <legend className="sr-only">Age group</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {AGE_GROUPS.map((a) => (
                  <label
                    key={a.value}
                    className={`flex cursor-pointer flex-col rounded-xl border px-5 py-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-400 ${
                      ageGroup === a.value ? 'border-brand-600 bg-brand-50' : 'border-ink/15 bg-surface hover:border-brand-600'
                    }`}
                  >
                    <input type="radio" name="age-group" value={a.value} checked={ageGroup === a.value} onChange={() => setAgeGroup(a.value)} className="sr-only" />
                    <span className="text-xl font-bold text-ink">{a.label}</span>
                    <span className="text-base text-muted">{a.hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Button type="button" onClick={nextFromAge} loading={saving} loadingText="Saving…">Continue</Button>
          </section>
        )}

        {step === 'purposes' && (
          <section aria-labelledby="purposes-heading" className="space-y-6">
            <div>
              <h1 id="purposes-heading" className="text-3xl font-bold text-ink">What brings you to Paiso?</h1>
              <p className="mt-2 text-lg text-muted">Pick as many as you like.</p>
            </div>
            <ChoiceChips
              name="purposes"
              options={purposeOptions(ageGroup, purposes).map((p) => ({ value: p, label: PURPOSE_LABELS[p] }))}
              selected={purposes}
              onToggle={(p) => setPurposes((s) => toggleValue(s, p))}
            />
            <StepButtons onBack={back} onNext={() => nextFromPurposes(false)} onSkip={() => nextFromPurposes(true)} canContinue={purposes.length > 0} saving={saving} />
          </section>
        )}

        {step === 'sources' && (
          <section aria-labelledby="sources-heading" className="space-y-6">
            <div>
              <h1 id="sources-heading" className="text-3xl font-bold text-ink">Where does your money come from?</h1>
              <p className="mt-2 text-lg text-muted">Choose all that apply.</p>
            </div>
            <ChoiceChips
              name="income-sources"
              options={incomeSourceOptions(ageGroup, sources).map((s) => ({ value: s, label: INCOME_SOURCE_LABELS[s] }))}
              selected={sources}
              onToggle={(s) => setSources((cur) => toggleIncomeSource(cur, s))}
            />
            <StepButtons onBack={back} onNext={() => nextFromSources(false)} onSkip={() => nextFromSources(true)} canContinue={sources.length > 0} saving={saving} />
          </section>
        )}

        {step === 'income' && (
          <section aria-labelledby="income-heading" className="space-y-6">
            <div>
              <h1 id="income-heading" className="text-3xl font-bold text-ink">About how much comes in each month?</h1>
              <p className="mt-2 text-lg text-muted">A rough number is fine. It’s used to work out how much is safe to spend each day.</p>
            </div>
            <div>
              <label htmlFor="onboarding-income" className="sr-only">Monthly income in rupees</label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-2xl font-bold text-muted" aria-hidden="true">₹</span>
                <input
                  id="onboarding-income"
                  inputMode="decimal"
                  autoFocus
                  value={income}
                  onChange={(e) => setIncome(e.target.value)}
                  placeholder="0"
                  className={`${inputBase} ${inputBorder(Boolean(error))} w-full pl-10 text-2xl font-bold`}
                />
              </div>
            </div>
            <StepButtons onBack={back} onNext={() => nextFromIncome(false)} onSkip={() => nextFromIncome(true)} canContinue={income.trim() !== ''} saving={saving} />
          </section>
        )}

        {step === 'fixed' && (
          <section aria-labelledby="fixed-heading" className="space-y-6">
            <div>
              <h1 id="fixed-heading" className="text-3xl font-bold text-ink">Any fixed costs every month?</h1>
              <p className="mt-2 text-lg text-muted">Rent, bills, EMIs or fees. We set them aside first, so what’s “safe to spend” really is.</p>
            </div>
            <div role="group" aria-label="Quick add" className="flex flex-wrap gap-2">
              {fixedQuickPicks(ageGroup).map((p) => {
                const added = fixedRows.some((r) => r.name === p.name)
                return (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => addFixedRow(p)}
                    disabled={added}
                    className={`rounded-full border px-4 py-2.5 text-base font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400 ${
                      added ? 'border-brand-700 bg-brand-700 text-white' : 'border-ink/15 bg-surface text-ink hover:border-brand-600'
                    }`}
                  >
                    {added ? '✓ ' : '+ '}{p.name}
                  </button>
                )
              })}
            </div>
            {fixedRows.length > 0 && (
              <ul className="space-y-3">
                {fixedRows.map((r) => (
                  <li key={r.key} className="grid grid-cols-2 gap-2 rounded-xl border border-ink/10 bg-surface p-3 sm:grid-cols-[minmax(0,1fr)_8rem_7.5rem_auto]">
                    <label className="sr-only" htmlFor={`fixed-name-${r.key}`}>Name</label>
                    <input id={`fixed-name-${r.key}`} value={r.name} maxLength={60} placeholder="Name" onChange={(e) => updateFixedRow(r.key, { name: e.target.value })} className={`${inputBase} ${inputBorder(false)} col-span-2 w-full text-base sm:col-span-1`} />
                    <label className="sr-only" htmlFor={`fixed-amount-${r.key}`}>{`Monthly amount for ${r.name || 'this expense'}`}</label>
                    <input id={`fixed-amount-${r.key}`} inputMode="decimal" value={r.amount} placeholder="₹ Amount" onChange={(e) => updateFixedRow(r.key, { amount: e.target.value })} className={`${inputBase} ${inputBorder(false)} w-full text-base`} />
                    <label className="sr-only" htmlFor={`fixed-due-${r.key}`}>Due day</label>
                    <select id={`fixed-due-${r.key}`} value={r.dueDay} onChange={(e) => updateFixedRow(r.key, { dueDay: e.target.value })} className={`${inputBase} ${inputBorder(false)} w-full text-base`}>
                      <option value="">Due: any day</option>
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>Day {d}</option>)}
                    </select>
                    <button type="button" onClick={() => setFixedRows((rows) => rows.filter((x) => x.key !== r.key))} aria-label={`Remove ${r.name || 'this expense'}`} className="col-span-2 h-11 rounded-lg px-3 text-base font-semibold text-danger hover:bg-danger-bg focus-visible:outline-3 focus-visible:outline-gold-400 sm:col-span-1 sm:h-13">
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" onClick={() => addFixedRow(null)} className="rounded-lg px-2 py-2 text-base font-semibold text-accent hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-gold-400">
              + Add something else
            </button>
            <StepButtons onBack={back} onNext={() => nextFromFixed(false)} onSkip={() => nextFromFixed(true)} canContinue={fixedRows.length > 0} saving={saving} nextLabel="Finish" />
          </section>
        )}

        {step === 'done' && (
          <section aria-labelledby="done-heading" className="space-y-6 text-center">
            <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-success-bg text-success">
              <svg viewBox="0 0 24 24" className="size-10" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12l5 5 9-10" />
              </svg>
            </div>
            <h1 id="done-heading" className="text-3xl font-bold text-ink">You’re all set, {firstName(user.fullName)}!</h1>
            {dailyBudget !== null ? (
              <p className="text-lg text-muted">
                After fixed expenses, you have about <span className="font-bold text-ink">{formatMoney(String(monthlyLeft), 'INR')}</span> to spend this month
                (around {formatMoney(dailyBudget, 'INR')} a day). Add goals and it adjusts for you.
              </p>
            ) : (
              <p className="text-lg text-muted">You can add your monthly income any time in Profile to see how much is safe to spend each day.</p>
            )}
            <Button type="button" onClick={() => navigate('/home', { replace: true })}>Go to Home</Button>
          </section>
        )}
      </main>
    </div>
  )
}

function StepButtons({ onBack, onNext, onSkip, canContinue, saving, nextLabel = 'Continue' }) {
  return (
    <div className="space-y-3">
      <Button type="button" onClick={onNext} disabled={!canContinue} loading={saving} loadingText="Saving…">{nextLabel}</Button>
      <div className="flex justify-between">
        <button type="button" onClick={onBack} disabled={saving} className={secondaryButton}>Back</button>
        <button type="button" onClick={onSkip} disabled={saving} className={secondaryButton}>Skip for now</button>
      </div>
    </div>
  )
}
