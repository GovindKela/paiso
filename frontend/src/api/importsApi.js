import { browserTimeZone } from '../utils/dates.js'
import { authorizedRequest } from './authApi.js'

/** @returns {Promise<{ enabled: boolean, importFrom: string | null, lastSyncedAt: string | null, pendingReview: number }>} */
export function getSmsImportSettings() {
  return authorizedRequest('/api/v1/imports/sms/settings')
}

/** Turning import on happens in the Android app (it needs the phone's SMS permission); the web can turn it off. */
export function updateSmsImportSettings({ enabled, importFrom }) {
  const tz = new URLSearchParams({ tz: browserTimeZone() })
  return authorizedRequest(`/api/v1/imports/sms/settings?${tz}`, { method: 'PUT', body: { enabled, importFrom } })
}

/** @returns {Promise<{ deleted: number }>} */
export function deleteImportedSmsData() {
  return authorizedRequest('/api/v1/imports/sms/data', { method: 'DELETE' })
}

/** @returns {Promise<Array<{ transaction: object, duplicateOf: object | null }>>} */
export function getReviewItems() {
  return authorizedRequest('/api/v1/imports/review')
}

export function confirmReviewItem(id) {
  return authorizedRequest(`/api/v1/imports/review/${encodeURIComponent(id)}/confirm`, { method: 'POST' })
}

export function mergeReviewItem(id) {
  return authorizedRequest(`/api/v1/imports/review/${encodeURIComponent(id)}/merge`, { method: 'POST' })
}

export function discardReviewItem(id) {
  return authorizedRequest(`/api/v1/imports/review/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
