import { goalTypeInfo } from './goalTypes.js'

export default function GoalTypeIcon({ type, size = 'size-12' }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-gold-300/30 text-accent`}>
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={goalTypeInfo(type).d} />
      </svg>
    </span>
  )
}
