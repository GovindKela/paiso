import { useState } from 'react'
import { deleteAccount } from '../../api/profileApi.js'
import { useAuth } from '../../auth/authContext.js'
import Alert from '../ui/Alert.jsx'
import Dialog from '../ui/Dialog.jsx'
import FieldError from '../ui/FieldError.jsx'
import PasswordField from '../ui/PasswordField.jsx'
import { inputBase, inputBorder, labelBase } from '../ui/fieldStyles.js'

export default function DeleteAccountSection() {
  const { logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState(false)

  function close() {
    setOpen(false)
    setPassword('')
    setConfirmation('')
    setErrors({})
    setFormError('')
  }

  async function submit(event) {
    event.preventDefault()
    setFormError('')
    const e = {}
    if (!password) e.password = 'Enter your password.'
    if (confirmation !== 'DELETE') e.confirmation = 'Type DELETE in capital letters.'
    setErrors(e)
    if (Object.keys(e).length > 0) return

    setDeleting(true)
    try {
      await deleteAccount({ password, confirmation })
      await logout() // clears local state; the route guard then shows the login page
    } catch (err) {
      setErrors(err.code === 'WRONG_PASSWORD' ? { password: err.message } : err.fieldErrors ?? {})
      setFormError(err.message)
      setDeleting(false)
    }
  }

  return (
    <>
      <p className="text-base text-ink">
        Permanently deletes your account, goals, saving history and photo. This can’t be undone.
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 h-11 rounded-lg border border-danger px-4 text-base font-semibold text-danger hover:bg-danger-bg focus-visible:outline-3 focus-visible:outline-gold-400"
      >
        Delete my account
      </button>

      {open && (
        <Dialog title="Delete your account?" onClose={close}>
          <form onSubmit={submit} noValidate className="space-y-5">
            {formError && <Alert>{formError}</Alert>}
            <p className="text-base">Everything in your Paiso account will be permanently deleted. This can’t be undone.</p>
            <PasswordField id="delete-password" label="Your password" value={password} onChange={setPassword} error={errors.password} autoComplete="current-password" />
            <div>
              <label htmlFor="delete-confirm" className={labelBase}>
                Type <span className="font-mono">DELETE</span> to confirm
              </label>
              <input
                id="delete-confirm"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                autoComplete="off"
                aria-invalid={Boolean(errors.confirmation)}
                aria-describedby={errors.confirmation ? 'confirmation-error' : undefined}
                className={`${inputBase} ${inputBorder(errors.confirmation)} w-full`}
              />
              <FieldError id="confirmation-error" message={errors.confirmation} />
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={close} className="h-12 rounded-lg border border-ink/15 px-5 text-base font-semibold hover:bg-paper focus-visible:outline-3 focus-visible:outline-gold-400">
                Keep my account
              </button>
              <button
                type="submit"
                disabled={deleting}
                className="h-12 rounded-lg bg-danger px-5 text-base font-semibold text-white hover:opacity-90 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400 disabled:opacity-60"
              >
                {deleting ? 'Deleting…' : 'Delete everything'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  )
}
