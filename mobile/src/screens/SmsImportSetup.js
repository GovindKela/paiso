import { useState } from 'react'
import { Text, View } from 'react-native'
import { Alert, Button, Chip, Muted, useStyles as useUi } from '../components/ui'
import { makeStyles } from '../theme'
import { requestSmsPermission, saveImportSettings, smsSupported, syncBankSms } from '../sms/smsSync'
import { toISODate } from '../utils/dates'

// "From when?" choices; all within the server's 1-year limit.
function startOptions() {
  const now = new Date()
  const monthsAgo = (n) => new Date(now.getFullYear(), now.getMonth() - n, now.getDate())
  return [
    { label: 'This month', date: new Date(now.getFullYear(), now.getMonth(), 1) },
    { label: '3 months', date: monthsAgo(3) },
    { label: '6 months', date: monthsAgo(6) },
    { label: '12 months', date: new Date(now.getFullYear() - 1, now.getMonth(), now.getDate() + 1) },
  ]
}

/**
 * Opt-in flow for bank-SMS import: explain → Android permission → start date → first import.
 * Used in sign-up and in Profile. `onDone(result)` at the end; `onSkip` if the user skips.
 */
export default function SmsImportSetup({ onDone, onSkip, skipLabel = 'Skip for now' }) {
  const s = useStyles()
  const ui = useUi()
  const [options] = useState(startOptions)
  const [stage, setStage] = useState('explain') // explain | when | importing | done
  const [choice, setChoice] = useState(1)
  const [progress, setProgress] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function allow() {
    setError('')
    if (await requestSmsPermission()) setStage('when')
    else setError('Paiso needs SMS access to import bank alerts. You can turn it on later in Profile.')
  }

  async function start() {
    setError('')
    setStage('importing')
    try {
      await saveImportSettings(true, toISODate(options[choice].date))
      const r = await syncBankSms({ onProgress: (done, total) => setProgress({ done, total }) })
      setResult(r)
      setStage('done')
    } catch (e) {
      setError(e.message)
      setStage('when')
    }
  }

  if (!smsSupported) {
    return (
      <View style={s.gap16}>
        <Muted>Importing bank SMS isn’t available on this device.</Muted>
        {onSkip ? <Button title="Continue" onPress={onSkip} /> : null}
      </View>
    )
  }

  return (
    <View style={s.gap16}>
      {error ? <Alert>{error}</Alert> : null}

      {stage === 'explain' && (
        <>
          <View style={s.box}>
            <Text style={s.h4}>What Paiso reads</Text>
            <Muted>• Bank and UPI transaction alerts only</Muted>
            <Text style={[s.h4, s.mt8]}>What Paiso never reads</Text>
            <Muted>• OTPs, personal chats or any other messages</Muted>
            <Muted style={s.mt8}>Messages are read on your phone. Only the amount, date, merchant and bank leave it, never the message itself. You can turn this off any time.</Muted>
          </View>
          <Button title="Allow access to bank SMS" onPress={allow} />
          {onSkip ? <Button variant="quiet" title={skipLabel} onPress={onSkip} /> : null}
        </>
      )}

      {stage === 'when' && (
        <>
          <Text style={ui.label}>Import transactions from…</Text>
          <View style={ui.wrap}>
            {options.map((o, i) => (
              <Chip key={o.label} size="lg" label={o.label} selected={choice === i} onPress={() => setChoice(i)} />
            ))}
          </View>
          <Muted small>Up to 1 year back. Older messages still on your phone can be imported later from Profile.</Muted>
          <Button title="Start import" onPress={start} />
        </>
      )}

      {stage === 'importing' && (
        <View style={s.box}>
          <Text style={s.h4}>Importing your transactions…</Text>
          <Muted>{progress ? `${progress.done} of ${progress.total} found` : 'Reading bank alerts on your phone'}</Muted>
        </View>
      )}

      {stage === 'done' && (
        <>
          <Alert variant="success">
            {result ? `Imported ${result.imported} transaction${result.imported === 1 ? '' : 's'}.` : 'Import is on.'}
            {result?.needsReview ? ` ${result.needsReview} ${result.needsReview === 1 ? 'needs' : 'need'} a quick check on Home.` : ''}
          </Alert>
          <Button title="Continue" onPress={() => onDone?.(result)} />
        </>
      )}
    </View>
  )
}

const useStyles = makeStyles((c) => ({
  gap16: { gap: 16 },
  mt8: { marginTop: 8 },
  h4: { fontSize: 17, fontWeight: '700', color: c.ink },
  box: { gap: 6, borderRadius: 12, backgroundColor: c.paper, paddingHorizontal: 16, paddingVertical: 14 },
}))
