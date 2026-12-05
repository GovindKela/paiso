import { useEffect, useState } from 'react'
import { formatMoney } from '../../utils/format.js'
import { PERIOD_LABELS } from './periods.js'

// Semicircle centred at (100, 100), radius 84. pathLength=100 lets the fill be set in percent.
const ARC = 'M 16 100 A 84 84 0 0 1 184 100'


/** Colour plus a word, so the status never relies on colour alone. */
function statusFor(ratio, overBudget) {
  if (overBudget) return { label: 'Over budget', stroke: 'stroke-danger', text: 'text-danger' }
  if (ratio > 0.5) return { label: 'On track', stroke: 'stroke-success', text: 'text-success' }
  if (ratio >= 0.2) return { label: 'Go easy', stroke: 'stroke-warning', text: 'text-warning' }
  return { label: 'Almost out', stroke: 'stroke-danger', text: 'text-danger' }
}

/** The arc: what's left of the period's share. `period` only changes the wording. */
export default function SafeToSpendMeter({ amount, limit, currency, period = 'MONTH' }) {
  const ratio = Number(limit) > 0 ? Math.min(Math.max(Number(amount) / Number(limit), 0), 1) : 0
  const overBudget = Number(amount) < 0
  const status = statusFor(ratio, overBudget)
  const title = PERIOD_LABELS[period].title

  // Start empty and fill on mount so the arc animates in.
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(ratio))
    return () => cancelAnimationFrame(frame)
  }, [ratio])

  // Negative means the share is already spent; show it with a real minus sign.
  const amountText = formatMoney(amount, currency, overBudget ? { sign: '-' } : undefined)
  const limitText = formatMoney(limit, currency)

  return (
    <div
      role="meter"
      aria-label={title}
      aria-valuemin={0}
      aria-valuemax={Number(limit)}
      aria-valuenow={Number(amount)}
      aria-valuetext={`${amountText} of ${limitText}. ${status.label}.`}
      className="relative mx-auto w-full max-w-xs"
    >
      <svg viewBox="0 0 200 110" className="w-full" aria-hidden="true">
        <path d={ARC} pathLength="100" fill="none" strokeWidth="16" strokeLinecap="round" className="stroke-brand-100" />
        <path
          d={ARC}
          pathLength="100"
          fill="none"
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray="100"
          strokeDashoffset={100 - shown * 100}
          className={`${status.stroke} motion-safe:transition-[stroke-dashoffset] motion-safe:duration-700 motion-safe:ease-out`}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-1 flex flex-col items-center text-center">
        <span className="text-sm font-semibold text-muted">{title}</span>
        <span className="text-4xl font-bold tracking-tight text-ink tabular-nums">{amountText}</span>
        <span className="mt-1 text-sm text-muted">
          of {limitText} · <span className={`font-semibold ${status.text}`}>{status.label}</span>
        </span>
      </div>
    </div>
  )
}
