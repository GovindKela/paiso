import { useState } from 'react'
import { datePresets, formatRange, toISODate, validateRange } from '../../utils/dates.js'
import { inputBase, inputBorder, labelBase } from '../ui/fieldStyles.js'

// Choices in the dropdown; "This month" is the default range.
const PRESET_IDS = ['this-month', 'last-7', 'last-month', 'last-3-months']

/**
 * Activity's header: the title and the range on one line, a small range dropdown on the right, and the
 * from/to pickers only when "Custom" is chosen. Calls onChange({ from, to }) with "YYYY-MM-DD" dates.
 */
export default function DateRangeFilter({ from, to, onChange }) {
  const [now] = useState(() => new Date())
  const today = toISODate(now)
  const presets = datePresets(now).filter((p) => PRESET_IDS.includes(p.id))
  const activePreset = presets.find((p) => p.from === from && p.to === to)

  const [customOpen, setCustomOpen] = useState(!activePreset)
  const [draftFrom, setDraftFrom] = useState(from)
  const [draftTo, setDraftTo] = useState(to)
  const [error, setError] = useState('')

  function choose(value) {
    setError('')
    if (value === 'custom') {
      setDraftFrom(from)
      setDraftTo(to)
      setCustomOpen(true)
      return
    }
    setCustomOpen(false)
    const preset = presets.find((p) => p.id === value)
    onChange({ from: preset.from, to: preset.to })
  }

  function applyCustom(event) {
    event.preventDefault()
    const problem = validateRange(draftFrom, draftTo)
    setError(problem ?? '')
    if (!problem) onChange({ from: draftFrom, to: draftTo })
  }

  const selected = customOpen || !activePreset ? 'custom' : activePreset.id

  return (
    <section aria-label="Date range" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-2xl font-bold text-ink">Activity</h1>
          <span className="text-base text-muted">{formatRange(from, to)}</span>
        </div>
        <div className="relative">
          <label htmlFor="range-preset" className="sr-only">Date range</label>
          <select
            id="range-preset"
            value={selected}
            onChange={(e) => choose(e.target.value)}
            className="h-10 cursor-pointer appearance-none rounded-lg border border-ink/15 bg-surface pr-9 pl-3 text-sm font-semibold text-ink hover:border-brand-600 focus:outline-none focus-visible:outline-3 focus-visible:outline-gold-400"
          >
            {presets.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
            <option value="custom">Custom</option>
          </select>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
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
    </section>
  )
}
