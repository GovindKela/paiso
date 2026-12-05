import { useEffect, useState } from 'react'
import { getHome } from '../api/homeApi.js'
import { useAuth } from '../auth/authContext.js'
import { useTransactionEditor } from '../transactions/transactionEditor.js'
import GettingStarted from '../components/home/GettingStarted.jsx'
import ReviewInbox from '../components/imports/ReviewInbox.jsx'
import FixedExpenseList from '../components/fixed/FixedExpenseList.jsx'
import SafeToSpendCard from '../components/home/SafeToSpendCard.jsx'
import SetIncomePrompt from '../components/home/SetIncomePrompt.jsx'
import TransactionList from '../components/home/TransactionList.jsx'
import AppShell from '../components/layout/AppShell.jsx'
import TotalsTiles from '../components/transactions/TotalsTiles.jsx'
import Alert from '../components/ui/Alert.jsx'
import Spinner from '../components/ui/Spinner.jsx'
import { firstName, formatLongDate, greetingFor } from '../utils/format.js'

export default function HomePage() {
  const { user, logout } = useAuth()
  const [home, setHome] = useState(null)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const { changeVersion } = useTransactionEditor() // refetch after a transaction is added/edited/deleted

  useEffect(() => {
    let active = true // ignore responses that arrive after unmount
    getHome()
      .then((data) => active && setHome(data))
      .catch((e) => {
        if (!active) return
        if (e.status === 401) logout() // session ended; the route guard sends the user to /login
        else setError(e.message)
      })
    return () => {
      active = false
    }
  }, [reloadKey, changeVersion, logout])

  function retry() {
    setError('')
    setReloadKey((k) => k + 1)
  }

  const name = firstName(home?.fullName ?? user.fullName)

  return (
    <AppShell>
      <title>Home · Paiso</title>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            {greetingFor()}, {name}
          </h1>
          <p className="mt-1 text-base text-muted">{formatLongDate()}</p>
        </div>

        {error && (
          <Alert>
            {error}{' '}
            <button type="button" onClick={retry} className="font-bold underline underline-offset-4">
              Try again
            </button>
          </Alert>
        )}

        {!home && !error && (
          <div className="flex justify-center py-16">
            <Spinner label="Loading your home screen" />
          </div>
        )}

        {home && (
          <>
            <ReviewInbox currency={home.currency} />
            <GettingStarted status={home.gettingStarted} />
            {home.safeToSpend ? (
              // key: reset the period switch to the saved preference when data reloads
              <SafeToSpendCard key={home.safeToSpend.preferredPeriod} safeToSpend={home.safeToSpend} today={home.today} currency={home.currency} />
            ) : (
              <section aria-label="Safe to spend" className="space-y-5 rounded-2xl border border-ink/10 bg-surface px-5 pt-6 pb-5">
                <SetIncomePrompt />
                <TotalsTiles spent={home.today.spent} received={home.today.received} currency={home.currency} />
              </section>
            )}
            <section aria-labelledby="fixed-heading" className="rounded-2xl border border-ink/10 bg-surface p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="fixed-heading" className="text-lg font-bold text-ink">Fixed expenses this month</h2>
                {home.fixedExpenses.length > 0 && (
                  <span className="text-sm text-muted">
                    {home.fixedExpenses.filter((e) => e.paidThisMonth).length} of {home.fixedExpenses.length} paid
                  </span>
                )}
              </div>
              <div className="mt-2">
                <FixedExpenseList expenses={home.fixedExpenses} currency={home.currency} onChanged={retry} />
              </div>
            </section>
            <TransactionList transactions={home.transactions} currency={home.currency} />
          </>
        )}
      </div>
    </AppShell>
  )
}
