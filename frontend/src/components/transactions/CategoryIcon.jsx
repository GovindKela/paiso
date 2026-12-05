import { categoryInfo } from './categories.js'

export default function CategoryIcon({ category, size = 'size-12' }) {
  const icon = categoryInfo(category)
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-brand-50 text-accent`}>
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={icon.d} />
      </svg>
    </span>
  )
}
