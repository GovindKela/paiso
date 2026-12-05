import { useEffect, useState } from 'react'
import { getFixedExpenses } from '../../api/fixedExpensesApi.js'
import FixedExpenseList from '../fixed/FixedExpenseList.jsx'
import Alert from '../ui/Alert.jsx'
import Spinner from '../ui/Spinner.jsx'

/** Manage fixed expenses from Profile (paying them happens from Home). */
export default function FixedExpensesSection({ currency }) {
  const [expenses, setExpenses] = useState(null)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    getFixedExpenses()
      .then((list) => active && setExpenses(list))
      .catch((e) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [reloadKey])

  if (error) return <Alert>{error}</Alert>
  if (!expenses) return <Spinner label="Loading fixed expenses" />
  return <FixedExpenseList expenses={expenses} currency={currency} showPayActions={false} onChanged={() => setReloadKey((k) => k + 1)} />
}
