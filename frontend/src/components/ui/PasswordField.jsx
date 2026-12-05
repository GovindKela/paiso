import { useState } from 'react'
import FieldError from './FieldError.jsx'
import { inputBase, inputBorder, labelBase } from './fieldStyles.js'

function EyeIcon({ crossed }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" />
      {crossed && <path d="M4 4l16 16" strokeLinecap="round" />}
    </svg>
  )
}

export default function PasswordField({ id = 'password', label = 'Password', value, onChange, error, disabled, autoComplete = 'current-password' }) {
  const [visible, setVisible] = useState(false)
  const errorId = error ? `${id}-error` : undefined

  return (
    <div>
      <label htmlFor={id} className={labelBase}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          maxLength={72}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          className={`${inputBase} ${inputBorder(error)} w-full pr-14`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          aria-controls={id}
          disabled={disabled}
          className="absolute inset-y-0 right-0 flex w-13 items-center justify-center rounded-r-lg text-muted hover:text-ink focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-gold-400"
        >
          <EyeIcon crossed={visible} />
        </button>
      </div>
      <FieldError id={errorId} message={error} />
    </div>
  )
}
