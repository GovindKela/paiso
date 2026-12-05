export default function BrandLogo({ inverted = false }) {
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 32 32" className="size-10" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill={inverted ? '#f7f5ef' : '#0f5c4d'} />
        <path
          d="M11 24V8h6.5a5 5 0 0 1 0 10H11"
          fill="none"
          stroke={inverted ? '#0f5c4d' : '#f4c95d'}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`text-2xl font-bold tracking-tight ${inverted ? 'text-white' : 'text-accent'}`}>Paiso</span>
    </div>
  )
}
