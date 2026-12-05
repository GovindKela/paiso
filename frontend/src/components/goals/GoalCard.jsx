import { formatShortDate } from '../../utils/dates.js'
import { formatMoney } from '../../utils/format.js'
import { goalTypeInfo } from './goalTypes.js'
import GoalTypeIcon from './GoalTypeIcon.jsx'

function StatusBadge({ goal }) {
  if (goal.status === 'COMPLETED') return <span className="rounded-full bg-success-bg px-3 py-1 text-sm font-semibold text-success">Completed</span>
  if (goal.status === 'OVERDUE') return <span className="rounded-full bg-danger-bg px-3 py-1 text-sm font-semibold text-danger">Overdue</span>
  if (goal.onPace === true) return <span className="rounded-full bg-success-bg px-3 py-1 text-sm font-semibold text-success">On pace</span>
  if (goal.onPace === false) return <span className="rounded-full bg-warning/10 px-3 py-1 text-sm font-semibold text-warning">Behind pace</span>
  return null
}

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 text-base font-semibold text-ink">{children}</dd>
    </div>
  )
}

const actionClass =
  'h-11 rounded-lg px-4 text-base font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400 disabled:cursor-not-allowed disabled:opacity-50'

export default function GoalCard({ goal, currency, onAdd, onWithdraw, onEdit, onDelete }) {
  const saved = Number(goal.savedAmount)
  const target = Number(goal.targetAmount)
  const percent = Math.min(100, Math.floor((saved / target) * 100))
  const completed = goal.status === 'COMPLETED'
  const headingId = `goal-${goal.id}`

  return (
    <article aria-labelledby={headingId} className="flex flex-col gap-5 rounded-2xl border border-ink/10 bg-surface p-5">
      <header className="flex items-start gap-4">
        <GoalTypeIcon type={goal.type} />
        <div className="min-w-0 flex-1">
          <h3 id={headingId} className="truncate text-lg font-bold text-ink">{goal.name}</h3>
          <p className="text-sm text-muted">{goalTypeInfo(goal.type).label}</p>
        </div>
        <StatusBadge goal={goal} />
      </header>

      {goal.note && <p className="-mt-2 text-base text-muted">{goal.note}</p>}

      <div>
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-base">
            <span className="text-xl font-bold text-ink">{formatMoney(goal.savedAmount, currency)}</span>
            <span className="text-muted"> of {formatMoney(goal.targetAmount, currency)}</span>
          </p>
          <span className="text-base font-semibold text-muted">{percent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label={`${goal.name} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="mt-2 h-3 overflow-hidden rounded-full bg-brand-100"
        >
          <div className={`h-full rounded-full ${completed ? 'bg-success' : 'bg-brand-600'}`} style={{ width: `${percent}%` }} />
        </div>
      </div>

      {!completed && (
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Detail label="Deadline">
            {formatShortDate(goal.deadline)}
            {goal.monthsLeft && <span className="block text-sm font-normal text-muted">{goal.monthsLeft} month{goal.monthsLeft > 1 ? 's' : ''} left</span>}
          </Detail>
          {goal.status === 'ACTIVE' && (
            <Detail label="Save each month">{formatMoney(goal.monthlyNeeded, currency)}</Detail>
          )}
          {goal.status === 'OVERDUE' && (
            <Detail label="Still needed">{formatMoney(goal.remainingAmount, currency)}</Detail>
          )}
          <Detail label="Projected finish">
            {goal.projectedFinish ? (
              formatShortDate(goal.projectedFinish)
            ) : (
              <span className="text-sm font-normal text-muted">Add money to see a projection</span>
            )}
          </Detail>
        </dl>
      )}

      {goal.status === 'OVERDUE' && (
        <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger">The deadline has passed. Edit the goal to set a new one.</p>
      )}

      <div className="mt-auto flex flex-wrap gap-2">
        {!completed && (
          <button type="button" onClick={onAdd} className={`${actionClass} bg-brand-700 text-white hover:bg-brand-800`}>
            Add money
          </button>
        )}
        <button type="button" onClick={onWithdraw} disabled={saved <= 0} className={`${actionClass} border border-ink/15 text-ink hover:border-brand-600`}>
          Withdraw
        </button>
        <button type="button" onClick={onEdit} className={`${actionClass} text-accent hover:bg-brand-50`}>
          Edit
        </button>
        <button type="button" onClick={onDelete} className={`${actionClass} text-danger hover:bg-danger-bg`}>
          Delete
        </button>
      </div>
    </article>
  )
}
