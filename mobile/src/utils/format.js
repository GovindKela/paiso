import { parsePhoneNumberFromString } from 'libphonenumber-js'

// Money arrives as decimal strings. Number() is used only to format for display, never for arithmetic.
const rupee = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

/** @param {{ sign?: '+' | '-' }} [options] force a leading sign (real minus, U+2212) */
export function formatMoney(amount, { sign } = {}) {
  const formatted = rupee.format(Math.abs(Number(amount)))
  if (sign === '+') return `+${formatted}`
  if (sign === '-') return `−${formatted}`
  return formatted
}

/** Short axis label: ₹950, ₹1.2K, ₹3.4L, ₹1.1Cr (Hermes has no compact notation). */
export function compactMoney(value) {
  const n = Math.abs(value)
  const fmt = (v, unit) => `₹${Number(v.toFixed(1))}${unit}`
  if (n >= 1e7) return fmt(n / 1e7, 'Cr')
  if (n >= 1e5) return fmt(n / 1e5, 'L')
  if (n >= 1e3) return fmt(n / 1e3, 'K')
  return `₹${Math.round(n)}`
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
}

export function formatLongDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(date)
}

export function greetingFor(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

/** "98765 43210" (India by default) or "+44 7911 123456" to E.164, or null if invalid. */
export function toE164(input) {
  const trimmed = input.trim()
  if (!trimmed) return null
  const parsed = trimmed.startsWith('+') ? parsePhoneNumberFromString(trimmed) : parsePhoneNumberFromString(trimmed, 'IN')
  return parsed?.isValid() ? parsed.number : null
}

/** Accepts "40000", "40,000", "1250.5". Returns a decimal string or null. */
export function parseAmount(input) {
  const cleaned = String(input ?? '').replace(/[,\s]/g, '')
  return /^\d{1,8}(\.\d{1,2})?$/.test(cleaned) ? cleaned : null
}

export const firstName = (name = '') => name.trim().split(/\s+/)[0]

export function initials(name) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts.at(-1)[0] : '')).toUpperCase() || '?'
}
