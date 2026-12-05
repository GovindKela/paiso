import { useState } from 'react'
import { updateAbout } from '../../api/profileApi.js'
import {
  AGE_GROUPS,
  INCOME_SOURCE_LABELS,
  incomeSourceOptions,
  PURPOSE_LABELS,
  purposeOptions,
  toggleIncomeSource,
  toggleValue,
} from '../../onboarding/options.js'
import Alert from '../ui/Alert.jsx'
import Button from '../ui/Button.jsx'
import ChoiceChips from '../ui/ChoiceChips.jsx'

/** The sign-up answers, editable later. */
export default function AboutYouForm({ profile, onSaved }) {
  const [ageGroup, setAgeGroup] = useState(profile.ageGroup)
  const [purposes, setPurposes] = useState(profile.purposes ?? [])
  const [sources, setSources] = useState(profile.incomeSources ?? [])
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setStatus(null)
    setSaving(true)
    try {
      onSaved(await updateAbout({ ageGroup, purposes, incomeSources: sources }))
      setStatus({ type: 'success', message: 'Saved.' })
    } catch (err) {
      setStatus({ type: 'error', message: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {status && <Alert variant={status.type}>{status.message}</Alert>}
      <ChoiceChips
        name="profile-age"
        type="radio"
        legend="Age group"
        options={AGE_GROUPS.map((a) => ({ value: a.value, label: a.label }))}
        selected={ageGroup ? [ageGroup] : []}
        onToggle={setAgeGroup}
      />
      <ChoiceChips
        name="profile-purposes"
        legend="What you use Paiso for"
        options={purposeOptions(ageGroup, purposes).map((p) => ({ value: p, label: PURPOSE_LABELS[p] }))}
        selected={purposes}
        onToggle={(p) => setPurposes((s) => toggleValue(s, p))}
      />
      <ChoiceChips
        name="profile-sources"
        legend="Where your money comes from"
        options={incomeSourceOptions(ageGroup, sources).map((s) => ({ value: s, label: INCOME_SOURCE_LABELS[s] }))}
        selected={sources}
        onToggle={(s) => setSources((cur) => toggleIncomeSource(cur, s))}
      />
      <div className="sm:max-w-xs">
        <Button type="submit" loading={saving} loadingText="Saving…">Save</Button>
      </div>
    </form>
  )
}
