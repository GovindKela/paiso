import { COUNTRIES } from '../../utils/phone.js'
import FieldError from './FieldError.jsx'
import { inputBase, inputBorder, labelBase } from './fieldStyles.js'

export default function PhoneField({ country, onCountryChange, value, onChange, error, disabled }) {
  const errorId = error ? 'phone-error' : undefined

  return (
    <div>
      <label htmlFor="phone" className={labelBase}>
        Phone number
      </label>
      <div className="flex gap-2">
        <label htmlFor="country" className="sr-only">
          Country
        </label>
        <select
          id="country"
          value={country}
          onChange={(e) => onCountryChange(e.target.value)}
          disabled={disabled}
          className={`${inputBase} ${inputBorder(false)} w-40 shrink-0 px-3 text-base`}
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name} ({c.dialCode})
            </option>
          ))}
        </select>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="98765 43210"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          className={`${inputBase} ${inputBorder(error)} min-w-0 flex-1`}
        />
      </div>
      <FieldError id={errorId} message={error} />
    </div>
  )
}
