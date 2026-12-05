// Calendar dates as "YYYY-MM-DD" strings in the browser's local time zone, the same format the API uses.

export const MAX_RANGE_DAYS = 366

export function browserTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

/** Local calendar date of a Date as "YYYY-MM-DD" (not toISOString, which is UTC). */
export function toISODate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** "YYYY-MM-DD" to a local Date at midnight, or null if malformed. */
export function parseISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return null
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null
}

/** Inclusive day count between two "YYYY-MM-DD" dates. */
export function daysInRange(from, to) {
  const ms = parseISODate(to) - parseISODate(from)
  return Math.round(ms / 86_400_000) + 1
}

function addDays(date, days) {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + days)
  return copy
}

/** Quick ranges, computed fresh from today. "This month" is the default. */
export function datePresets(today = new Date()) {
  const y = today.getFullYear()
  const m = today.getMonth()
  const iso = toISODate
  return [
    { id: 'this-month', label: 'This month', from: iso(new Date(y, m, 1)), to: iso(today) },
    { id: 'last-month', label: 'Last month', from: iso(new Date(y, m - 1, 1)), to: iso(new Date(y, m, 0)) },
    { id: 'last-7', label: 'Last 7 days', from: iso(addDays(today, -6)), to: iso(today) },
    { id: 'last-30', label: 'Last 30 days', from: iso(addDays(today, -29)), to: iso(today) },
    { id: 'last-3-months', label: 'Last 3 months', from: iso(new Date(y, m - 2, 1)), to: iso(today) },
  ]
}

/** Client-side mirror of the server's rules, for instant feedback. Returns an error message or null. */
export function validateRange(from, to, today = new Date()) {
  const start = parseISODate(from)
  const end = parseISODate(to)
  if (!start || !end) return 'Choose both a start and an end date.'
  if (start > end) return 'Start date must be on or before the end date.'
  if (to > toISODate(today)) return 'End date can’t be in the future.'
  if (daysInRange(from, to) > MAX_RANGE_DAYS) return 'Date range can be at most 1 year.'
  return null
}

const dayMonth = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })
const dayMonthYear = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
const monthYear = new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric' })
const weekdayDayMonth = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' })

/** e.g. "1 Dec – 5 Dec 2026" */
export function formatRange(from, to) {
  const start = parseISODate(from)
  const end = parseISODate(to)
  if (!start || !end) return ''
  const sameYear = start.getFullYear() === end.getFullYear()
  return `${(sameYear ? dayMonth : dayMonthYear).format(start)} – ${dayMonthYear.format(end)}`
}

/** Short label for a chart bucket of the given granularity. */
export function formatBucket(start, end, granularity) {
  const s = parseISODate(start)
  const e = parseISODate(end)
  if (granularity === 'MONTH') return monthYear.format(s)
  if (granularity === 'WEEK') return start === end ? dayMonth.format(s) : `${dayMonth.format(s)} – ${dayMonth.format(e)}`
  return dayMonth.format(s)
}

/** Day header: "Today", "Yesterday" or "Mon, 1 Dec". */
export function formatDayHeading(isoDate, today = new Date()) {
  if (isoDate === toISODate(today)) return 'Today'
  if (isoDate === toISODate(addDays(today, -1))) return 'Yesterday'
  return weekdayDayMonth.format(parseISODate(isoDate))
}

const shortDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

/** "YYYY-MM-DD" to e.g. "5 Mar 2027". */
export function formatShortDate(isoDate) {
  const date = parseISODate(isoDate)
  return date ? shortDate.format(date) : ''
}
