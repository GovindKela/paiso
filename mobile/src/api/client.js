import * as Keychain from 'react-native-keychain'
import { API_BASE } from '../config'

// The access token lives only in memory. The refresh token is kept in the Android Keystore
// (react-native-keychain), never in plain storage.
const KEYCHAIN_SERVICE = 'paiso.refresh-token'
let accessToken = null
let refreshInFlight = null
let onSessionExpired = () => {}

export class ApiError extends Error {
  constructor({ status, code, message, fieldErrors = {} }) {
    super(message)
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler
}

export const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

/** Adds the phone's time zone, so "today", months and deadlines match the user's calendar. */
export const withTz = (path) => `${path}${path.includes('?') ? '&' : '?'}tz=${encodeURIComponent(timeZone())}`

/** For requests the app can't make through fetch(), like <Image> loading the profile photo. */
export const getAccessToken = () => accessToken

async function request(path, { method = 'GET', body, token } = {}) {
  const isForm = body instanceof FormData
  const headers = { Accept: 'application/json', 'X-Paiso-Client': 'android' }
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, { method, headers, body: body === undefined ? undefined : isForm ? body : JSON.stringify(body) })
  } catch {
    throw new ApiError({ status: 0, code: 'NETWORK_ERROR', message: "Can't reach Paiso. Check your internet connection." })
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      code: data?.code ?? 'UNKNOWN_ERROR',
      message: data?.detail ?? (response.status === 413 ? 'That file is too large.' : 'Something went wrong. Please try again.'),
      fieldErrors: data?.errors ?? {},
    })
  }
  return data
}

async function storeSession(data) {
  accessToken = data.accessToken
  await Keychain.setGenericPassword('paiso', data.refreshToken, {
    service: KEYCHAIN_SERVICE,
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  })
  return data.user
}

async function clearSession() {
  accessToken = null
  await Keychain.resetGenericPassword({ service: KEYCHAIN_SERVICE })
}

export async function login(phone, password) {
  return storeSession(await request('/api/v1/auth/login', { method: 'POST', body: { phone, password } }))
}

export function register(account) {
  return request('/api/v1/auth/register', { method: 'POST', body: account })
}

/** Restores or renews the session from the stored refresh token. One request at a time (rotation). */
export function refreshSession() {
  refreshInFlight ??= (async () => {
    const saved = await Keychain.getGenericPassword({ service: KEYCHAIN_SERVICE })
    if (!saved) throw new ApiError({ status: 401, code: 'NO_SESSION', message: 'Please log in.' })
    try {
      return await storeSession(await request('/api/v1/auth/refresh', { method: 'POST', body: { refreshToken: saved.password } }))
    } catch (e) {
      if (e.status === 401) await clearSession()
      throw e
    }
  })().finally(() => {
    refreshInFlight = null
  })
  return refreshInFlight
}

export async function logout() {
  const saved = await Keychain.getGenericPassword({ service: KEYCHAIN_SERVICE })
  try {
    if (saved) await request('/api/v1/auth/logout', { method: 'POST', body: { refreshToken: saved.password } })
  } catch {
    // offline: the server-side token simply expires
  } finally {
    await clearSession()
  }
}

/** Calls a protected endpoint; renews an expired access token once, otherwise ends the session. */
export async function api(path, options = {}) {
  try {
    if (!accessToken) await refreshSession()
    try {
      return await request(path, { ...options, token: accessToken })
    } catch (e) {
      if (e.status !== 401) throw e
      await refreshSession()
      return await request(path, { ...options, token: accessToken })
    }
  } catch (e) {
    if (e.status === 401) onSessionExpired()
    throw e
  }
}
