import { NativeEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native'
import { api, timeZone } from '../api/client'
import { parseBankSms } from './parseBankSms'

const { PaisoSms } = NativeModules
const BATCH_SIZE = 200 // the server's per-request limit
const RESCAN_OVERLAP_MS = 2 * 24 * 60 * 60 * 1000 // re-read a little before the last sync; uploads are idempotent

export const smsSupported = Platform.OS === 'android' && Boolean(PaisoSms)

export async function hasSmsPermission() {
  if (!smsSupported) return false
  const [read, receive] = await Promise.all([
    PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS),
    PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECEIVE_SMS),
  ])
  return read && receive
}

/** Shows Android's permission prompt. Returns true only if both read and receive were allowed. */
export async function requestSmsPermission() {
  if (!smsSupported) return false
  const result = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.READ_SMS,
    PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
  ])
  return Object.values(result).every((r) => r === PermissionsAndroid.RESULTS.GRANTED)
}

export const getImportSettings = () => api('/api/v1/imports/sms/settings')

export const saveImportSettings = (enabled, importFrom) =>
  api(`/api/v1/imports/sms/settings?tz=${encodeURIComponent(timeZone())}`, { method: 'PUT', body: { enabled, importFrom } })

async function upload(items, onProgress) {
  const total = { imported: 0, needsReview: 0, possibleDuplicates: 0, skipped: 0 }
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const result = await api(`/api/v1/imports/sms?tz=${encodeURIComponent(timeZone())}`, {
      method: 'POST',
      body: { items: items.slice(i, i + BATCH_SIZE) },
    })
    total.imported += result.imported
    total.needsReview += result.needsReview
    total.possibleDuplicates += result.possibleDuplicates
    total.skipped += result.skippedAlreadyImported + result.skippedOutOfRange
    onProgress?.(Math.min(items.length, i + BATCH_SIZE), items.length)
  }
  return total
}

/**
 * Reads bank SMS from the inbox since the right point (the chosen start date, or shortly before the
 * last sync), parses them on the phone and uploads only the extracted fields.
 */
export async function syncBankSms({ onProgress } = {}) {
  const settings = await getImportSettings()
  if (!settings.enabled || !(await hasSmsPermission())) return null
  const [y, m, d] = settings.importFrom.split('-').map(Number)
  let since = new Date(y, m - 1, d).getTime()
  if (settings.lastSyncedAt) since = Math.max(since, new Date(settings.lastSyncedAt).getTime() - RESCAN_OVERLAP_MS)

  const messages = await PaisoSms.readBankSms(since)
  const items = messages.map(parseBankSms).filter(Boolean)
  onProgress?.(0, items.length)
  return { found: items.length, ...(await upload(items, onProgress)) }
}

/** Live import while the app is open. Returns an unsubscribe function. */
export function listenForBankSms(onImported) {
  if (!smsSupported) return () => {}
  const emitter = new NativeEventEmitter(PaisoSms)
  const subscription = emitter.addListener('PaisoBankSms', async (sms) => {
    const item = parseBankSms(sms)
    if (!item) return
    try {
      onImported?.(await upload([item]))
    } catch {
      // not uploaded now; the next inbox scan (on app open) picks it up again
    }
  })
  PaisoSms.startListening().catch(() => {})
  return () => {
    subscription.remove()
    PaisoSms.stopListening().catch(() => {})
  }
}
