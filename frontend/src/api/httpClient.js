/** Error carrying the backend's problem+json details (status, code, message, per-field errors). */
export class ApiError extends Error {
  constructor({ status, code, message, fieldErrors = {} }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

const NETWORK_ERROR_MESSAGE = "Can't reach Paiso right now. Check your internet connection and try again."
const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.'
const TOO_LARGE_MESSAGE = 'That file is too large.'

/**
 * Request to our own API. Cookies are same-origin only, never sent to other sites.
 * A FormData body is sent as multipart (the browser sets the boundary); anything else as JSON.
 * @param {string} path
 * @param {{ method?: string, body?: unknown, token?: string | null, as?: 'json' | 'blob' }} [options]
 */
export async function request(path, { method = 'GET', body, token, as = 'json' } = {}) {
  const isForm = body instanceof FormData
  const headers = { Accept: as === 'blob' ? '*/*' : 'application/json' }
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError({ status: 0, code: 'NETWORK_ERROR', message: NETWORK_ERROR_MESSAGE })
  }

  if (response.ok && as === 'blob') return response.blob()

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      code: data?.code ?? 'UNKNOWN_ERROR',
      message: data?.detail ?? (response.status === 413 ? TOO_LARGE_MESSAGE : GENERIC_ERROR_MESSAGE),
      fieldErrors: data?.errors ?? {},
    })
  }
  return data
}
