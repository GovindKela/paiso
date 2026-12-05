import { useCallback, useState } from 'react'
import { Text, View } from 'react-native'
import { api } from '../api/client'
import { Alert, Button, ConfirmRow, Spinner } from '../components/ui'
import { useLoader } from '../hooks/useLoader'
import { getImportSettings, hasSmsPermission, saveImportSettings, syncBankSms } from '../sms/smsSync'
import { makeStyles } from '../theme'
import { useTransactionEditor } from '../transactions/TransactionEditor'
import { formatShortDate } from '../utils/dates'
import SmsImportSetup from './SmsImportSetup'

/** Profile section: status of bank-SMS import, set it up, sync, turn off, delete what it imported. */
export default function SmsImportSection() {
  const s = useStyles()
  const { notifyChanged } = useTransactionEditor()
  const fetcher = useCallback(async () => ({ settings: await getImportSettings(), permitted: await hasSmsPermission() }), [])
  const { data, reload } = useLoader(fetcher, [fetcher])
  const [settingUp, setSettingUp] = useState(false)
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  async function run(fn, success) {
    setBusy(true)
    setStatus(null)
    try {
      const r = await fn()
      setStatus({ type: 'success', message: success(r) })
      notifyChanged()
      await reload()
    } catch (e) {
      setStatus({ type: 'error', message: e.message })
    } finally {
      setBusy(false)
      setConfirmingDelete(false)
    }
  }

  if (!data) return <Spinner label="Loading SMS import settings" />
  const { settings, permitted } = data
  const on = settings.enabled && permitted

  if (settingUp) {
    return (
      <SmsImportSetup
        skipLabel="Cancel"
        onSkip={() => setSettingUp(false)}
        onDone={() => {
          setSettingUp(false)
          notifyChanged()
          reload()
        }}
      />
    )
  }

  return (
    <>
      {status ? <Alert variant={status.type}>{status.message}</Alert> : null}
      <View style={s.box}>
        {on ? (
          <>
            <Text style={s.strong}>On · importing bank SMS since {formatShortDate(settings.importFrom)}</Text>
            <Text style={s.small}>
              {settings.lastSyncedAt ? `Last synced ${new Date(settings.lastSyncedAt).toLocaleString('en-IN')}` : 'Not synced yet'}
              {settings.pendingReview > 0 ? ` · ${settings.pendingReview} waiting for your review on Home` : ''}
            </Text>
          </>
        ) : (
          <>
            <Text style={s.strong}>{settings.enabled ? 'On, but SMS permission is off on this phone' : 'Off'}</Text>
            <Text style={s.small}>It reads only bank alerts, never OTPs or personal messages, and only the amount, date and merchant leave your phone.</Text>
          </>
        )}
      </View>
      <View style={s.actions}>
        {!on && <Button small title="Set up SMS import" onPress={() => setSettingUp(true)} />}
        {on && (
          <Button small title="Sync now" loading={busy} onPress={() => run(syncBankSms, (r) => `Imported ${r?.imported ?? 0} new transaction${r?.imported === 1 ? '' : 's'}.`)} />
        )}
        {settings.enabled && (
          <Button small variant="outline" title="Turn off" disabled={busy} onPress={() => run(() => saveImportSettings(false, null), () => 'SMS import is off. Nothing new will be imported.')} />
        )}
      </View>
      {confirmingDelete ? (
        <ConfirmRow
          message="This removes every transaction imported from SMS. Ones you added yourself stay. It can’t be undone."
          confirmLabel="Yes, delete them"
          busy={busy}
          onConfirm={() => run(() => api('/api/v1/imports/sms/data', { method: 'DELETE' }), (r) => `Deleted ${r.deleted} imported transaction${r.deleted === 1 ? '' : 's'}.`)}
          onCancel={() => setConfirmingDelete(false)}
        />
      ) : (
        <Button small variant="danger" title="Delete imported transactions" onPress={() => setConfirmingDelete(true)} />
      )}
    </>
  )
}

const useStyles = makeStyles((c) => ({
  box: { gap: 4, borderRadius: 12, backgroundColor: c.paper, paddingHorizontal: 16, paddingVertical: 12 },
  strong: { fontSize: 16, fontWeight: '600', color: c.ink },
  small: { fontSize: 14, lineHeight: 20, color: c.muted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
}))
