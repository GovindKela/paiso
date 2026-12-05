import { useCallback, useMemo, useState } from 'react'
import TransactionFormDialog from '../components/transactions/TransactionFormDialog.jsx'
import { TransactionEditorContext } from './transactionEditor.js'

/** Owns the one add/edit dialog so Home, Activity and the phone "+ Add" button all share it. */
export default function TransactionEditorProvider({ children }) {
  // null = closed; { transaction: null, prefill? } = add; { transaction } = edit
  const [editing, setEditing] = useState(null)
  const [changeVersion, setChangeVersion] = useState(0)

  // `prefill` (optional) seeds a new transaction, e.g. "Mark paid" on a fixed expense.
  const openAdd = useCallback((prefill) => setEditing({ transaction: null, prefill: prefill?.title ? prefill : null }), [])
  const openEdit = useCallback((transaction) => setEditing({ transaction }), [])

  const value = useMemo(() => ({ openAdd, openEdit, changeVersion }), [openAdd, openEdit, changeVersion])

  return (
    <TransactionEditorContext value={value}>
      {children}
      {editing && (
        <TransactionFormDialog
          transaction={editing.transaction}
          prefill={editing.prefill}
          onClose={() => setEditing(null)}
          onChanged={() => {
            setEditing(null)
            setChangeVersion((v) => v + 1)
          }}
        />
      )}
    </TransactionEditorContext>
  )
}
