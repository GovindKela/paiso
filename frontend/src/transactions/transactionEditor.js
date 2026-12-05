import { createContext, useContext } from 'react'

export const TransactionEditorContext = createContext(null)

/**
 * Open the add/edit transaction form from anywhere, and react to saved changes.
 * @returns {{ openAdd: (prefill?: { title, amount, category, fixedExpenseId }) => void, openEdit: (transaction: object) => void, changeVersion: number, notifyChanged: () => void }}
 * `changeVersion` goes up after every save or delete; pages include it in their fetch effects.
 */
export function useTransactionEditor() {
  const context = useContext(TransactionEditorContext)
  if (!context) throw new Error('useTransactionEditor must be used inside <TransactionEditorProvider>')
  return context
}
