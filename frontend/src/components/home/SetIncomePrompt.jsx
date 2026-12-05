import { Link } from 'react-router'

/** Shown in place of the meter until a monthly income is set. */
export default function SetIncomePrompt() {
  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-accent" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" />
        </svg>
      </div>
      <h2 className="text-xl font-bold text-ink">How much is safe to spend today?</h2>
      <p className="max-w-sm text-base text-muted">Add your monthly income and Paiso will work out a daily amount for you.</p>
      <Link
        to="/profile#money"
        className="inline-flex h-11 items-center rounded-lg bg-brand-700 px-5 text-base font-semibold text-white hover:bg-brand-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
      >
        Add monthly income
      </Link>
    </div>
  )
}
