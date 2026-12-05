// Money arrives as decimal strings. Number() is used only to format for display, never for arithmetic.

/**
 * @param {string} amount decimal string, e.g. "1250.00"
 * @param {string} currency ISO 4217 code, e.g. "INR"
 * @param {{ sign?: '+' | '-' }} [options] force a leading sign (uses a real minus, U+2212)
 */
export function formatMoney(amount, currency, { sign } = {}) {
  const formatted = new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Math.abs(Number(amount)))
  if (sign === '+') return `+${formatted}`
  if (sign === '-') return `−${formatted}`
  return formatted
}

export function formatTime(isoInstant) {
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(isoInstant))
}

export function formatLongDate(date = new Date()) {
  return new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).format(date)
}

export function greetingFor(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function firstName(fullName) {
  return fullName.trim().split(/\s+/)[0]
}
