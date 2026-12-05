import { useEffect, useState } from 'react'
import { deleteImportedSmsData, getSmsImportSettings, updateSmsImportSettings } from '../../api/importsApi.js'
import { useTransactionEditor } from '../../transactions/transactionEditor.js'
import { formatShortDate } from '../../utils/dates.js'
import Alert from '../ui/Alert.jsx'
import Spinner from '../ui/Spinner.jsx'

const button =
  'h-11 rounded-lg border px-4 text-base font-semibold focus-visible:outline-3 focus-visible:outline-gold-400 disabled:opacity-60'

/**
 * Status of bank-SMS import. Switching it ON happens in the Android app (only the phone can grant SMS
 * permission); here the user can see it, turn it off, and delete everything it imported.
 */
export default function SmsImportSection() {
  const { notifyChanged } = useTransactionEditor()
  const [settings, setSettings] = useState(null)
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  useEffect(() => {
    let active = true
    getSmsImportSettings()
      .then((s) => active && setSettings(s))
      .catch((e) => active && setStatus({ type: 'error', message: e.message }))
    return () => {
      active = false
    }
  }, [])

  async function run(fn, success) {
    setBusy(true)
    setStatus(null)
    try {
      const result = await fn()
      setStatus({ type: 'success', message: success(result) })
      notifyChanged()
    } catch (e) {
      setStatus({ type: 'error', message: e.message })
    } finally {
      setBusy(false)
      setConfirmingDelete(false)
    }
  }

  if (!settings && !status) return <Spinner label="Loading SMS import settings" />

  return (
    <div className="space-y-4">
      {status && <Alert variant={status.type}>{status.message}</Alert>}
      {settings && (
        <>
          <div className="rounded-xl bg-paper px-4 py-3 text-base">
            {settings.enabled ? (
              <>
                <p className="font-semibold text-ink">On · importing bank SMS since {formatShortDate(settings.importFrom)}</p>
                <p className="text-sm text-muted">
                  {settings.lastSyncedAt ? `Last synced ${new Date(settings.lastSyncedAt).toLocaleString()}` : 'Not synced yet'}
                  {settings.pendingReview > 0 ? ` · ${settings.pendingReview} waiting for your review on Home` : ''}
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold text-ink">Off</p>
                <p className="text-sm text-muted">
                  Turn it on in the Paiso Android app (coming soon). It reads only bank alerts, never OTPs or personal messages,
                  and only the amount, date and merchant leave your phone.
                </p>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {settings.enabled && (
              <button
                type="button"
                disabled={busy}
                onClick={() => run(async () => setSettings(await updateSmsImportSettings({ enabled: false })), () => 'SMS import is off. Nothing new will be imported.')}
                className={`${button} border-ink/15 text-ink hover:border-brand-600`}
              >
                Turn off
              </button>
            )}
            {confirmingDelete ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(deleteImportedSmsData, (r) => `Deleted ${r.deleted} imported transaction${r.deleted === 1 ? '' : 's'}.`)}
                  className={`${button} border-danger bg-danger text-white hover:opacity-90`}
                >
                  Yes, delete them
                </button>
                <button type="button" onClick={() => setConfirmingDelete(false)} className={`${button} border-transparent hover:bg-paper`}>
                  Cancel
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirmingDelete(true)} className={`${button} border-danger text-danger hover:bg-danger-bg`}>
                Delete imported transactions
              </button>
            )}
          </div>
          {confirmingDelete && (
            <p className="text-sm text-muted">This removes every transaction imported from SMS. Ones you added yourself stay. It can’t be undone.</p>
          )}
        </>
      )}
    </div>
  )
}
