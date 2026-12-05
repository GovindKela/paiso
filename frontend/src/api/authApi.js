import { request } from './httpClient.js'

// Access token lives only in memory (never localStorage) so injected scripts can't read it
// from storage. The refresh token is an HttpOnly cookie that JavaScript can't see at all.
let accessToken = null
let refreshInFlight = null

/**
 * @param {string} phone E.164 phone number, e.g. "+919876543210"
 * @returns {Promise<{id: string, fullName: string, phone: string, email: string | null}>} the logged-in user
 */
export async function login(phone, password) {
  const data = await request('/api/v1/auth/login', { method: 'POST', body: { phone, password } })
  accessToken = data.accessToken
  return data.user
}

/**
 * Exchanges the refresh cookie for a new access token (and a rotated cookie).
 * Single-flight: concurrent callers share one request, because two parallel refreshes with the
 * same cookie look like token theft to the server, which then revokes every session.
 */
export function refreshSession() {
  refreshInFlight ??= request('/api/v1/auth/refresh', { method: 'POST' })
    .then((data) => {
      accessToken = data.accessToken
      return data.user
    })
    .finally(() => {
      refreshInFlight = null
    })
  return refreshInFlight
}

/** Always ends the local session, even if the server can't be reached. */
export async function logout() {
  try {
    await request('/api/v1/auth/logout', { method: 'POST' })
  } catch {
    // Server-side revoke failed (e.g. offline); the token still expires on its own.
  } finally {
    accessToken = null
  }
}

/** Calls a protected endpoint; on an expired access token, refreshes once and retries. */
export async function authorizedRequest(path, options = {}) {
  if (!accessToken) await refreshSession()
  try {
    return await request(path, { ...options, token: accessToken })
  } catch (error) {
    if (error.status !== 401) throw error
    await refreshSession()
    return request(path, { ...options, token: accessToken })
  }
}

/**
 * Creates the account (it does not log in; call login() next).
 * @param {{ fullName: string, phone: string, email?: string | null, password: string, acceptedTerms: boolean }} account
 */
export function register(account) {
  return request('/api/v1/auth/register', { method: 'POST', body: account })
}
