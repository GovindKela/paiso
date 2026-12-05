import { fixedCategoryInfo } from './fixedExpenseOptions.js'

export default function FixedCategoryIcon({ category, size = 'size-11' }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-brand-50 text-accent`}>
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={fixedCategoryInfo(category).d} />
      </svg>
    </span>
  )
}
