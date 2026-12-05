import { browserTimeZone } from '../utils/dates.js'
import { authorizedRequest } from './authApi.js'

// tz decides which month "paid this month" refers to.
const withTz = (path) => `${path}?${new URLSearchParams({ tz: browserTimeZone() })}`

/**
 * @returns {Promise<Array<{ id, name, category, amount: string, dueDay: number | null, dueDate: string | null,
 *                           paidThisMonth: boolean, paidAmount: string | null, countedAmount: string }>>}
 */
export function getFixedExpenses() {
  return authorizedRequest(withTz('/api/v1/fixed-expenses'))
}

/** @param {{ name: string, category: string, amount: string, dueDay?: number | null }} expense */
export function createFixedExpense(expense) {
  return authorizedRequest(withTz('/api/v1/fixed-expenses'), { method: 'POST', body: expense })
}

export function updateFixedExpense(id, expense) {
  return authorizedRequest(withTz(`/api/v1/fixed-expenses/${encodeURIComponent(id)}`), { method: 'PUT', body: expense })
}

export function deleteFixedExpense(id) {
  return authorizedRequest(`/api/v1/fixed-expenses/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
