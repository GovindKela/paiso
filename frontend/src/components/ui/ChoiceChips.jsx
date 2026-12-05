/**
 * Accessible multi- or single-select chips. Each chip is a real checkbox/radio (screen readers and
 * keyboards work), styled as a large tappable pill.
 */
export default function ChoiceChips({ name, legend, options, selected, onToggle, type = 'checkbox', describedBy }) {
  return (
    <fieldset aria-describedby={describedBy}>
      {legend && <legend className="mb-3 block text-base font-semibold text-ink">{legend}</legend>}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const checked = selected.includes(o.value)
          return (
            <label
              key={o.value}
              className={`cursor-pointer rounded-full border px-4 py-2.5 text-base font-semibold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-400 ${
                checked ? 'border-brand-700 bg-brand-700 text-white' : 'border-ink/15 bg-surface text-ink hover:border-brand-600'
              }`}
            >
              <input type={type} name={name} value={o.value} checked={checked} onChange={() => onToggle(o.value)} className="sr-only" />
              {checked && type === 'checkbox' && <span aria-hidden="true">✓ </span>}
              {o.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
