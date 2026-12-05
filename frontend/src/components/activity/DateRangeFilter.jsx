import { useState } from 'react'
import { datePresets, formatRange, toISODate, validateRange } from '../../utils/dates.js'
import { inputBase, inputBorder, labelBase } from '../ui/fieldStyles.js'

const chipBase =
  'rounded-full border px-4 py-2 text-base font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400'
const chipOn = 'border-brand-700 bg-brand-700 text-white'
const chipOff = 'border-ink/15 bg-surface text-ink hover:border-brand-600'

/** Preset chips plus a custom from/to picker. Calls onChange({ from, to }) with "YYYY-MM-DD" dates. */
export default function DateRangeFilter({ from, to, onChange }) {
  const [now] = useState(() => new Date())
  const today = toISODate(now)
  const presets = datePresets(now)
  const activePreset = presets.find((p) => p.from === from && p.to === to)

  const [customOpen, setCustomOpen] = useState(!activePreset)
  const [draftFrom, setDraftFrom] = useState(from)
  const [draftTo, setDraftTo] = useState(to)
  const [error, setError] = useState('')

  function choosePreset(preset) {
    setCustomOpen(false)
    setError('')
    onChange({ from: preset.from, to: preset.to })
  }

  function openCustom() {
    setDraftFrom(from)
    setDraftTo(to)
    setError('')
    setCustomOpen(true)
  }

  function applyCustom(event) {
    event.preventDefault()
    const problem = validateRange(draftFrom, draftTo)
    setError(problem ?? '')
    if (!problem) onChange({ from: draftFrom, to: draftTo })
  }

  const isCustom = customOpen || !activePreset

  return (
    <section aria-label="Date range" className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick date ranges">
        {presets.map((p) => {
          const on = !isCustom && activePreset?.id === p.id
          return (
            <button key={p.id} type="button" aria-pressed={on} onClick={() => choosePreset(p)} className={`${chipBase} ${on ? chipOn : chipOff}`}>
              {p.label}
            </button>
          )
        })}
        <button type="button" aria-pressed={isCustom} aria-expanded={customOpen} onClick={openCustom} className={`${chipBase} ${isCustom ? chipOn : chipOff}`}>
          Custom
        </button>
      </div>

      {customOpen && (
        <form onSubmit={applyCustom} noValidate className="flex flex-wrap items-end gap-3 rounded-xl border border-ink/10 bg-surface p-4">
          <div>
            <label htmlFor="range-from" className={labelBase}>From</label>
            <input
              id="range-from"
              type="date"
              value={draftFrom}
              max={draftTo || today}
              onChange={(e) => setDraftFrom(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'range-error' : undefined}
              className={`${inputBase} ${inputBorder(Boolean(error))} w-44 text-base`}
            />
          </div>
          <div>
            <label htmlFor="range-to" className={labelBase}>To</label>
            <input
              id="range-to"
              type="date"
              value={draftTo}
              min={draftFrom || undefined}
              max={today}
              onChange={(e) => setDraftTo(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'range-error' : undefined}
              className={`${inputBase} ${inputBorder(Boolean(error))} w-44 text-base`}
            />
          </div>
          <button
            type="submit"
            className="h-13 rounded-lg bg-brand-700 px-6 text-base font-semibold text-white hover:bg-brand-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
          >
            Apply
          </button>
          {error && (
            <p id="range-error" role="alert" className="w-full text-sm font-medium text-danger">
              {error}
            </p>
          )}
          <p className="w-full text-sm text-muted">Up to 1 year, ending today or earlier.</p>
        </form>
      )}

      <p className="text-base text-muted">
        Showing <span className="font-semibold text-ink">{formatRange(from, to)}</span>
      </p>
    </section>
  )
}
