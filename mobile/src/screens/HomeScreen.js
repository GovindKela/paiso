import { useCallback, useEffect, useState } from 'react'
import { AppState, RefreshControl, Text, View } from 'react-native'
import { api, withTz } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { FixedExpenseList } from '../components/fixed'
import { GettingStarted, ReviewInbox, SafeToSpendCard, SetIncomePrompt, TotalsTiles } from '../components/home'
import { AppHeader } from '../components/layout'
import TransactionRow from '../components/TransactionRow'
import { AddIconButton, Alert, Card, H1, Muted, Screen, Section, Spinner } from '../components/ui'
import { useLoader } from '../hooks/useLoader'
import { listenForBankSms, syncBankSms } from '../sms/smsSync'
import { makeStyles } from '../theme'
import { useTransactionEditor } from '../transactions/TransactionEditor'
import { firstName, formatLongDate, greetingFor } from '../utils/format'

export default function HomeScreen({ navigation }) {
  const s = useStyles()
  const { user } = useAuth()
  const { changeVersion, notifyChanged, openAdd } = useTransactionEditor()
  const { data: home, error, reload } = useLoader(() => api(withTz('/api/v1/home')), [changeVersion])
  const [refreshing, setRefreshing] = useState(false)

  // New bank SMS: scan on open and on return to the app, and listen live while it's open.
  const sync = useCallback(async () => {
    try {
      const r = await syncBankSms()
      if (r?.imported) notifyChanged() // new items simply appear in the list or under Need review
    } catch {
      // import problems shouldn't block Home; Profile shows the import status
    }
  }, [notifyChanged])

  useEffect(() => {
    sync()
    const appState = AppState.addEventListener('change', (state) => state === 'active' && sync())
    const stop = listenForBankSms(() => notifyChanged())
    return () => {
      appState.remove()
      stop()
    }
  }, [sync, notifyChanged])

  async function onRefresh() {
    setRefreshing(true)
    await sync()
    await reload()
    setRefreshing(false)
  }

  const goProfile = (section) => navigation.navigate('Profile', { screen: 'ProfileSection', params: { section }, initial: false })

  return (
    <View style={s.flex}>
      <AppHeader />
      <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View>
          <H1>
            {greetingFor()}, {firstName(home?.fullName ?? user.fullName)}
          </H1>
          <Muted style={s.mt4}>{formatLongDate()}</Muted>
        </View>

        {error ? <Alert action={{ label: 'Try again', onPress: reload }}>{error}</Alert> : null}
        {!home && !error ? <Spinner label="Loading your home screen" /> : null}

        {home && (
          <>
            <ReviewInbox />
            <GettingStarted status={home.gettingStarted} onGoals={() => navigation.navigate('Goals')} onProfile={() => goProfile('details')} />
            {home.safeToSpend ? (
              <SafeToSpendCard key={home.safeToSpend.preferredPeriod} safeToSpend={home.safeToSpend} today={home.today} />
            ) : (
              <Card style={s.gap20}>
                <SetIncomePrompt onAdd={() => goProfile('money')} />
                <TotalsTiles spent={home.today.spent} received={home.today.received} />
              </Card>
            )}
            <Section
              title="Fixed expenses this month"
              note={home.fixedExpenses.length > 0 ? `${home.fixedExpenses.filter((e) => e.paidThisMonth).length} of ${home.fixedExpenses.length} paid` : null}
            >
              <FixedExpenseList expenses={home.fixedExpenses} onChanged={reload} />
            </Section>

            <Card>
              <View style={s.listHead}>
                <View style={s.titleRow}>
                  <Text style={s.h3}>Today’s transactions</Text>
                  <Text style={s.small}>{home.transactions.length} total</Text>
                </View>
                <AddIconButton onPress={() => openAdd()} />
              </View>
              {home.transactions.length === 0 ? (
                <Text style={s.empty}>No transactions yet today. Tap + whenever you spend or receive money.</Text>
              ) : (
                <View style={s.mt8}>
                  {home.transactions.map((t, i) => (
                    <TransactionRow key={t.id} transaction={t} first={i === 0} />
                  ))}
                </View>
              )}
            </Card>
          </>
        )}
      </Screen>
    </View>
  )
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1, backgroundColor: c.paper },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  gap20: { gap: 20 },
  h3: { fontSize: 18, fontWeight: '700', color: c.ink },
  small: { fontSize: 14, color: c.muted },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  empty: { marginTop: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: c.dashed, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 32, textAlign: 'center', fontSize: 16, lineHeight: 22, color: c.muted },
}))
