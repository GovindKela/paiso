/** Titled card used for each Profile section. */
export default function ProfileCard({ id, title, description, tone = 'default', children }) {
  return (
    <section
      aria-labelledby={id}
      className={`rounded-2xl border bg-surface p-5 sm:p-6 ${tone === 'danger' ? 'border-danger/40' : 'border-ink/10'}`}
    >
      <h2 id={id} className={`text-lg font-bold ${tone === 'danger' ? 'text-danger' : 'text-ink'}`}>{title}</h2>
      {description && <p className="mt-1 text-base text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}
