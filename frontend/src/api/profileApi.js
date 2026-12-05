import { authorizedRequest } from './authApi.js'

/** @returns {Promise<{ id, fullName, phone, email, emailVerified, monthlyIncome: string, currency, photoVersion: number | null, memberSince }>} */
export function getProfile() {
  return authorizedRequest('/api/v1/profile')
}

export function updateProfile({ fullName, email }) {
  return authorizedRequest('/api/v1/profile', { method: 'PUT', body: { fullName, email } })
}

/** @param {string} monthlyIncome decimal string */
export function updateMoneySettings({ monthlyIncome, currency }) {
  return authorizedRequest('/api/v1/profile/money', { method: 'PUT', body: { monthlyIncome, currency } })
}

export function uploadPhoto(file) {
  const form = new FormData()
  form.append('photo', file)
  return authorizedRequest('/api/v1/profile/photo', { method: 'PUT', body: form })
}

export function deletePhoto() {
  return authorizedRequest('/api/v1/profile/photo', { method: 'DELETE' })
}

/** The photo needs the bearer token, so it's fetched as a blob instead of a plain <img src>. */
export function getPhotoBlob(version) {
  return authorizedRequest(`/api/v1/profile/photo?v=${encodeURIComponent(version)}`, { as: 'blob' })
}

export function changePassword({ currentPassword, newPassword }) {
  return authorizedRequest('/api/v1/auth/password', { method: 'POST', body: { currentPassword, newPassword } })
}

/** @returns {Promise<{ revoked: number }>} */
export function logOutOtherDevices() {
  return authorizedRequest('/api/v1/auth/sessions/logout-others', { method: 'POST' })
}

export function deleteAccount({ password, confirmation }) {
  return authorizedRequest('/api/v1/auth/account', { method: 'DELETE', body: { password, confirmation } })
}

/** @param {{ ageGroup: string, purposes: string[], incomeSources: string[] }} about */
export function updateAbout({ ageGroup, purposes, incomeSources }) {
  return authorizedRequest('/api/v1/profile/about', { method: 'PUT', body: { ageGroup, purposes, incomeSources } })
}

/** @param {'MONTH' | 'WEEK' | 'DAY'} period Home's default Safe to spend view */
export function updateSafeToSpendPeriod(period) {
  return authorizedRequest('/api/v1/profile/safe-to-spend-period', { method: 'PUT', body: { period } })
}
