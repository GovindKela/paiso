import { browserTimeZone } from '../utils/dates.js'
import { authorizedRequest } from './authApi.js'

/**
 * @returns {Promise<{
 *   fullName: string,
 *   currency: string,
 *   safeToSpend: { amount: string, limit: string },
 *   today: { spent: string, received: string },
 *   transactions: Array<{ id: string, title: string, category: string, paymentMethod: string,
 *                         direction: 'DEBIT' | 'CREDIT', amount: string, occurredAt: string }>
 * }>} money values are decimal strings
 */
export function getHome() {
  return authorizedRequest(`/api/v1/home?${new URLSearchParams({ tz: browserTimeZone() })}`)
}
