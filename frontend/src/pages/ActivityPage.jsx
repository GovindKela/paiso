import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { getActivity } from '../api/activityApi.js'
import { useAuth } from '../auth/authContext.js'
import AddTransactionButton from '../components/transactions/AddTransactionButton.jsx'
import { useTransactionEditor } from '../transactions/transactionEditor.js'
import DateRangeFilter from '../components/activity/DateRangeFilter.jsx'
import DayGroupedTransactions from '../components/activity/DayGroupedTransactions.jsx'
import SpendingByCategoryChart from '../components/activity/SpendingByCategoryChart.jsx'
import SpendingOverTimeChart from '../components/activity/SpendingOverTimeChart.jsx'
import AppShell from '../components/layout/AppShell.jsx'
import { categoryLabel } from '../components/transactions/categories.js'
import TotalsTiles from '../components/transactions/TotalsTiles.jsx'
import Alert from '../components/ui/Alert.jsx'
import Spinner from '../components/ui/Spinner.jsx'
import { datePresets } from '../utils/dates.js'

const card = 'rounded-2xl border border-ink/10 bg-surface p-5'

export default function ActivityPage() {
  const { logout } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const thisMonth = datePresets()[0]
  // Range and category live in the URL so reload, back/forward and bookmarks keep them.
  const from = searchParams.get('from') ?? thisMonth.from
  const to = searchParams.get('to') ?? thisMonth.to
  const category = searchParams.get('category')

  const [activity, setActivity] = useState(null)
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const { changeVersion } = useTransactionEditor() // refetch (from page 0) after any transaction change
  const requestId = useRef(0) // drops responses for a range/filter the user already moved away from

  useEffect(() => {
    const id = ++requestId.current
    getActivity({ from, to, category })
      .then((data) => {
        if (id !== requestId.current) return
        setActivity(data)
        setItems(data.transactions.items)
        setError('')
      })
      .catch((e) => {
        if (id !== requestId.current) return
        if (e.status === 401) logout()
        else setError(e.message)
      })
  }, [from, to, category, reloadKey, changeVersion, logout])

  async function loadMore() {
    const id = requestId.current
    setLoadingMore(true)
    try {
      const data = await getActivity({ from, to, category, page: activity.transactions.page + 1 })
      if (id !== requestId.current) return
      setActivity(data)
      setItems((prev) => [...prev, ...data.transactions.items])
    } catch (e) {
      if (id === requestId.current) setError(e.message)
    } finally {
      setLoadingMore(false)
    }
  }

  function updateParams(changes) {
    const next = new URLSearchParams(searchParams)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    setSearchParams(next)
  }

  function retry() {
    setError('')
    setReloadKey((k) => k + 1)
  }

  // A different range or filter than the data on screen means a fetch is in flight.
  const stale = !activity || activity.from !== from || activity.to !== to

  return (
    <AppShell width="max-w-6xl">
      <title>Activity · Paiso</title>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-ink">Activity</h1>

        <DateRangeFilter key={`${from}|${to}`} from={from} to={to} onChange={(range) => updateParams({ ...range, category: null })} />

        {error && (
          <Alert>
            {error}{' '}
            <button type="button" onClick={retry} className="font-bold underline underline-offset-4">
              Try again
            </button>{' '}
            <button type="button" onClick={() => setSearchParams({})} className="font-bold underline underline-offset-4">
              Show this month
            </button>
          </Alert>
        )}

        {!activity && !error && (
          <div className="flex justify-center py-16">
            <Spinner label="Loading activity" />
          </div>
        )}

        {activity && activity.transactions.totalItems === 0 && !category && (
          <div className="rounded-2xl border border-dashed border-ink/20 bg-surface px-5 py-12 text-center">
            <h2 className="text-xl font-bold text-ink">No activity in this range yet</h2>
            <p className="mx-auto mt-2 max-w-md text-base text-muted">
              Add the money you spend and receive, and your charts and spending breakdown will appear here.
            </p>
            <div className="mt-5 flex justify-center">
              <AddTransactionButton />
            </div>
          </div>
        )}

        {activity && (activity.transactions.totalItems > 0 || category) && (
          <div className={`grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] ${stale ? 'opacity-60' : ''}`} aria-busy={stale}>
            <div className="space-y-6">
              <TotalsTiles spent={activity.totals.spent} received={activity.totals.received} currency={activity.currency} spentLabel="Spent" receivedLabel="Received" />
              <section aria-labelledby="by-category-heading" className={card}>
                <h2 id="by-category-heading" className="mb-4 text-lg font-bold text-ink">Where your money went</h2>
                <SpendingByCategoryChart
                  spendingByCategory={activity.spendingByCategory}
                  totalSpent={activity.totals.spent}
                  currency={activity.currency}
                  selectedCategory={category}
                  onSelectCategory={(c) => updateParams({ category: c })}
                />
              </section>
              <section aria-labelledby="over-time-heading" className={card}>
                <h2 id="over-time-heading" className="text-lg font-bold text-ink">Spending over time</h2>
                <SpendingOverTimeChart spendingOverTime={activity.spendingOverTime} currency={activity.currency} />
              </section>
            </div>

            {/* On wide screens the list matches the chart column's height and scrolls inside itself:
                the absolutely positioned card doesn't add to the grid row height, so the left column sets it. */}
            <div className="lg:relative">
              <section aria-labelledby="transactions-heading" className={`${card} flex flex-col lg:absolute lg:inset-0`}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <h2 id="transactions-heading" className="text-lg font-bold text-ink">Transactions</h2>
                    <span className="text-sm text-muted">{activity.transactions.totalItems} total</span>
                  </div>
                  <AddTransactionButton compact />
                </div>
                {category && (
                  <button
                    type="button"
                    onClick={() => updateParams({ category: null })}
                    className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-accent hover:bg-brand-100 focus-visible:outline-3 focus-visible:outline-gold-400"
                  >
                    Showing {categoryLabel(category)} only
                    <span aria-hidden="true">✕</span>
                    <span className="sr-only">, clear filter</span>
                  </button>
                )}

                {/* tabIndex lets keyboard users focus the region and scroll it with arrow keys. */}
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Transaction list"
                  className="relative -mx-2 px-2 focus-visible:outline-3 focus-visible:outline-gold-400 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain"
                >
                  {items.length === 0 ? (
                    <p className="py-10 text-center text-base text-muted">No transactions in this range.</p>
                  ) : (
                    <DayGroupedTransactions items={items} dayTotals={activity.transactions.dayTotals} currency={activity.currency} />
                  )}

                  {activity.transactions.hasMore && (
                    <button
                      type="button"
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="mt-4 h-12 w-full rounded-lg border border-brand-700 text-base font-semibold text-accent hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-gold-400 disabled:opacity-60"
                    >
                      {loadingMore ? 'Loading…' : `Load more (${activity.transactions.totalItems - items.length} left)`}
                    </button>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
