import { Navigate, useLocation } from 'react-router'
import Spinner from '../components/ui/Spinner.jsx'
import { useAuth } from './authContext.js'

function FullPageSpinner() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <Spinner label="Loading Paiso" />
    </div>
  )
}

/**
 * Only logged-in users; others go to /login and come back afterwards.
 * Users who haven't answered the required sign-up question (age group) are sent to /welcome first,
 * except on the onboarding page itself (`allowIncomplete`).
 */
export function RequireAuth({ children, allowIncomplete = false }) {
  const { status, user } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageSpinner />
  if (status !== 'authenticated') return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!allowIncomplete && !user.ageGroup) return <Navigate to="/welcome" replace />
  return children
}

/** Only logged-out users (login, sign up); logged-in users go home. */
export function GuestOnly({ children }) {
  const { status } = useAuth()
  if (status === 'loading') return <FullPageSpinner />
  if (status === 'authenticated') return <Navigate to="/home" replace />
  return children
}
