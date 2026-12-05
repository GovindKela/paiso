import { browserTimeZone } from '../utils/dates.js'
import { authorizedRequest } from './authApi.js'

export const ACTIVITY_PAGE_SIZE = 50

/**
 * @param {{ from: string, to: string, category?: string | null, page?: number }} params dates as "YYYY-MM-DD"
 * @returns {Promise<{
 *   currency: string, from: string, to: string, timeZone: string,
 *   totals: { spent: string, received: string },
 *   spendingByCategory: Array<{ category: string, amount: string }>,
 *   spendingOverTime: { granularity: 'DAY' | 'WEEK' | 'MONTH', buckets: Array<{ start: string, end: string, amount: string }> },
 *   transactions: { items: object[], page: number, size: number, totalItems: number, hasMore: boolean,
 *                   dayTotals: Array<{ date: string, spent: string, received: string }> }
 * }>} money values are decimal strings
 */
export function getActivity({ from, to, category, page = 0 }) {
  const params = new URLSearchParams({ from, to, tz: browserTimeZone(), page: String(page), size: String(ACTIVITY_PAGE_SIZE) })
  if (category) params.set('category', category)
  return authorizedRequest(`/api/v1/activity?${params}`)
}
