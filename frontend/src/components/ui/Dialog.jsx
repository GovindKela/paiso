import { useEffect, useRef } from 'react'

/**
 * Modal built on the native <dialog>: focus trap, Esc to close and inert background come from the
 * browser. Mark the field that should get focus on open with `data-autofocus`. Mount it only while open (parent renders it conditionally) so each opening starts fresh.
 * Full screen on phones, a centred card elsewhere.
 */
export default function Dialog({ title, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    // showModal() focuses the first focusable element (the close button); prefer a marked field.
    dialog.querySelector('[data-autofocus]')?.focus()
    return () => dialog.open && dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault() // let React state decide when to unmount
        onClose()
      }}
      className="m-auto w-full max-w-lg rounded-2xl bg-surface p-0 text-ink shadow-xl backdrop:bg-black/55 max-sm:h-dvh max-sm:max-h-none max-sm:max-w-none max-sm:rounded-none"
    >
      <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
        <h2 id="dialog-title" className="text-xl font-bold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex size-10 items-center justify-center rounded-lg text-muted hover:bg-paper hover:text-ink focus-visible:outline-3 focus-visible:outline-gold-400"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <div className="px-5 py-5">{children}</div>
    </dialog>
  )
}
