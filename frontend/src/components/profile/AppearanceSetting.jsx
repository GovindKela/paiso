import { useTheme } from '../../theme/theme.js'

const OPTIONS = [
  { value: 'system', label: 'System', hint: 'Match this device' },
  { value: 'light', label: 'Light', hint: 'Always light' },
  { value: 'dark', label: 'Dark', hint: 'Always dark' },
]

/** Applies instantly and is remembered on this device only. */
export default function AppearanceSetting() {
  const { preference, setPreference } = useTheme()

  return (
    <fieldset>
      <legend className="sr-only">Theme</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {OPTIONS.map((o) => (
          <label
            key={o.value}
            className={`flex cursor-pointer flex-col rounded-xl border px-4 py-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-400 ${
              preference === o.value ? 'border-brand-600 bg-brand-50' : 'border-ink/15 hover:border-brand-600'
            }`}
          >
            <input type="radio" name="theme" value={o.value} checked={preference === o.value} onChange={() => setPreference(o.value)} className="sr-only" />
            <span className="text-base font-semibold text-ink">{o.label}</span>
            <span className="text-sm text-muted">{o.hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
