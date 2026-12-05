import { browserTimeZone } from '../utils/dates.js'
import { authorizedRequest } from './authApi.js'

// Every call sends the browser's time zone so "today", deadlines and months-left match the user's calendar.
const withTz = (path) => `${path}?${new URLSearchParams({ tz: browserTimeZone() })}`

/** @returns {Promise<{ currency: string, summary: object, goals: object[], completed: object[] }>} */
export function getGoals() {
  return authorizedRequest(withTz('/api/v1/goals'))
}

/** @param {{ name, type, targetAmount: string, deadline: string, startingAmount?: string, note?: string }} goal */
export function createGoal(goal) {
  return authorizedRequest(withTz('/api/v1/goals'), { method: 'POST', body: goal })
}

export function updateGoal(id, goal) {
  return authorizedRequest(withTz(`/api/v1/goals/${encodeURIComponent(id)}`), { method: 'PUT', body: goal })
}

export function deleteGoal(id) {
  return authorizedRequest(`/api/v1/goals/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

/** @param {'ADD' | 'WITHDRAW'} type @param {string} amount decimal string */
export function contributeToGoal(id, type, amount) {
  return authorizedRequest(withTz(`/api/v1/goals/${encodeURIComponent(id)}/contributions`), { method: 'POST', body: { type, amount } })
}
