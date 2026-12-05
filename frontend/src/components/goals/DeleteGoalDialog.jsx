import { useState } from 'react'
import { deleteGoal } from '../../api/goalsApi.js'
import Alert from '../ui/Alert.jsx'
import Dialog from '../ui/Dialog.jsx'

export default function DeleteGoalDialog({ goal, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  async function confirm() {
    setDeleting(true)
    try {
      await deleteGoal(goal.id)
      onDeleted(goal.id)
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  return (
    <Dialog title="Delete goal?" onClose={onClose}>
      <div className="space-y-5">
        {error && <Alert>{error}</Alert>}
        <p className="text-base">
          <span className="font-semibold">{goal.name}</span> and its saving history will be permanently deleted. This can’t be undone.
        </p>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-12 rounded-lg border border-ink/15 px-5 text-base font-semibold hover:bg-paper focus-visible:outline-3 focus-visible:outline-gold-400"
          >
            Keep goal
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={deleting}
            className="h-12 rounded-lg bg-danger px-5 text-base font-semibold text-white hover:opacity-90 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400 disabled:opacity-60"
          >
            {deleting ? 'Deleting…' : 'Delete goal'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
