import { useEffect, useState } from 'react'
import { getGoals } from '../api/goalsApi.js'
import { useAuth } from '../auth/authContext.js'
import ContributionDialog from '../components/goals/ContributionDialog.jsx'
import DeleteGoalDialog from '../components/goals/DeleteGoalDialog.jsx'
import GoalCard from '../components/goals/GoalCard.jsx'
import GoalFormDialog from '../components/goals/GoalFormDialog.jsx'
import GoalsSummary from '../components/goals/GoalsSummary.jsx'
import AppShell from '../components/layout/AppShell.jsx'
import Alert from '../components/ui/Alert.jsx'
import Spinner from '../components/ui/Spinner.jsx'

export default function GoalsPage() {
  const { logout } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  // Which dialog is open: { kind: 'create' | 'edit' | 'add' | 'withdraw' | 'delete', goal? }
  const [dialog, setDialog] = useState(null)

  useEffect(() => {
    let active = true
    getGoals()
      .then((d) => {
        if (!active) return
        setData(d)
        setError('')
      })
      .catch((e) => {
        if (!active) return
        if (e.status === 401) logout()
        else setError(e.message)
      })
    return () => {
      active = false
    }
  }, [reloadKey, logout])

  const reload = () => setReloadKey((k) => k + 1)

  // Any change can move the monthly plan, so refetch the overview instead of patching it locally.
  function afterChange() {
    setDialog(null)
    reload()
  }

  const currency = data?.currency ?? 'INR'
  const cardProps = (goal) => ({
    goal,
    currency,
    onAdd: () => setDialog({ kind: 'add', goal }),
    onWithdraw: () => setDialog({ kind: 'withdraw', goal }),
    onEdit: () => setDialog({ kind: 'edit', goal }),
    onDelete: () => setDialog({ kind: 'delete', goal }),
  })

  return (
    <AppShell width="max-w-6xl">
      <title>Goals · Paiso</title>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-ink">Goals</h1>
          <button
            type="button"
            onClick={() => setDialog({ kind: 'create' })}
            className="h-12 rounded-lg bg-brand-700 px-5 text-base font-semibold text-white hover:bg-brand-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
          >
            + New goal
          </button>
        </div>

        {error && (
          <Alert>
            {error}{' '}
            <button type="button" onClick={reload} className="font-bold underline underline-offset-4">Try again</button>
          </Alert>
        )}

        {!data && !error && (
          <div className="flex justify-center py-16">
            <Spinner label="Loading goals" />
          </div>
        )}

        {data && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="lg:sticky lg:top-6 lg:self-start">
              <GoalsSummary summary={data.summary} currency={currency} />
            </div>

            <div className="space-y-8">
              <section aria-labelledby="active-goals-heading">
                <h2 id="active-goals-heading" className="mb-3 text-lg font-bold text-ink">
                  Active goals <span className="font-normal text-muted">({data.goals.length})</span>
                </h2>
                {data.goals.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-ink/20 px-5 py-10 text-center">
                    <p className="text-lg font-semibold text-ink">No goals yet</p>
                    <p className="mt-1 text-base text-muted">Saving for a trip, a gadget or a rainy day? Create a goal and Paiso will plan it for you.</p>
                  </div>
                ) : (
                  <div className="grid gap-4 2xl:grid-cols-2">
                    {data.goals.map((g) => <GoalCard key={g.id} {...cardProps(g)} />)}
                  </div>
                )}
              </section>

              {data.completed.length > 0 && (
                <details className="group">
                  <summary className="cursor-pointer list-none rounded-lg text-lg font-bold text-ink focus-visible:outline-3 focus-visible:outline-gold-400">
                    <span className="inline-block transition-transform group-open:rotate-90" aria-hidden="true">›</span>{' '}
                    Completed <span className="font-normal text-muted">({data.completed.length})</span>
                  </summary>
                  <div className="mt-3 grid gap-4 2xl:grid-cols-2">
                    {data.completed.map((g) => <GoalCard key={g.id} {...cardProps(g)} />)}
                  </div>
                </details>
              )}
            </div>
          </div>
        )}
      </div>

      {(dialog?.kind === 'create' || dialog?.kind === 'edit') && (
        <GoalFormDialog goal={dialog.goal} onClose={() => setDialog(null)} onSaved={afterChange} />
      )}
      {(dialog?.kind === 'add' || dialog?.kind === 'withdraw') && (
        <ContributionDialog
          goal={dialog.goal}
          mode={dialog.kind === 'add' ? 'ADD' : 'WITHDRAW'}
          currency={currency}
          onClose={() => setDialog(null)}
          onSaved={afterChange}
        />
      )}
      {dialog?.kind === 'delete' && <DeleteGoalDialog goal={dialog.goal} onClose={() => setDialog(null)} onDeleted={afterChange} />}
    </AppShell>
  )
}
