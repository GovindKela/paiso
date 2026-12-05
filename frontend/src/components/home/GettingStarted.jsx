import { Link } from 'react-router'
import { useTransactionEditor } from '../../transactions/transactionEditor.js'

function Step({ done, title, children }) {
  return (
    <li className="flex items-center gap-4 py-3">
      <span
        className={`flex size-8 shrink-0 items-center justify-center rounded-full border-2 ${done ? 'border-success bg-success text-white' : 'border-ink/20 text-transparent'}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12l5 5 9-10" />
        </svg>
      </span>
      <span className={`min-w-0 flex-1 text-base font-semibold ${done ? 'text-muted line-through' : 'text-ink'}`}>
        {title}
        <span className="sr-only">{done ? ' (done)' : ' (to do)'}</span>
      </span>
      {!done && children}
    </li>
  )
}

const actionClass =
  'shrink-0 rounded-lg border border-ink/15 px-3 py-1.5 text-sm font-semibold text-accent hover:border-brand-600 focus-visible:outline-3 focus-visible:outline-gold-400'

/** First-steps checklist for new users. Hidden once all steps are done. */
export default function GettingStarted({ status }) {
  const { openAdd } = useTransactionEditor()
  if (status.addedTransaction && status.createdGoal && status.completedProfile) return null
  const doneCount = [status.addedTransaction, status.createdGoal, status.completedProfile].filter(Boolean).length

  return (
    <section aria-labelledby="getting-started-heading" className="rounded-2xl border border-ink/10 bg-surface p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="getting-started-heading" className="text-lg font-bold text-ink">Get started</h2>
        <span className="text-sm text-muted">{doneCount} of 3 done</span>
      </div>
      <ul className="mt-2 divide-y divide-ink/10">
        <Step done={status.addedTransaction} title="Add your first transaction">
          <button type="button" onClick={openAdd} className={actionClass}>Add</button>
        </Step>
        <Step done={status.createdGoal} title="Set a savings goal">
          <Link to="/goals" className={actionClass}>Set goal</Link>
        </Step>
        <Step done={status.completedProfile} title="Complete your profile">
          <Link to="/profile/details" className={actionClass}>Complete</Link>
        </Step>
      </ul>
    </section>
  )
}
