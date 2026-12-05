import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import AuthProvider from './auth/AuthProvider.jsx'
import { GuestOnly, RequireAuth } from './auth/RouteGuards.jsx'
import Spinner from './components/ui/Spinner.jsx'
import GoalsPage from './pages/GoalsPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LegalPage from './pages/LegalPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import OnboardingPage from './pages/OnboardingPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import TransactionEditorProvider from './transactions/TransactionEditorProvider.jsx'

// Loaded on demand: it pulls in the chart library, which login and home don't need.
const ActivityPage = lazy(() => import('./pages/ActivityPage.jsx'))

function PageSpinner() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <Spinner label="Loading page" />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TransactionEditorProvider>
          <Suspense fallback={<PageSpinner />}>
            <Routes>
              <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
              <Route path="/signup" element={<GuestOnly><SignupPage /></GuestOnly>} />
              <Route path="/welcome" element={<RequireAuth allowIncomplete><OnboardingPage /></RequireAuth>} />
              <Route path="/terms" element={<LegalPage kind="terms" />} />
              <Route path="/privacy" element={<LegalPage kind="privacy" />} />
              <Route path="/home" element={<RequireAuth><HomePage /></RequireAuth>} />
              <Route path="/activity" element={<RequireAuth><ActivityPage /></RequireAuth>} />
              <Route path="/goals" element={<RequireAuth><GoalsPage /></RequireAuth>} />
              <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
              <Route path="*" element={<Navigate to="/home" replace />} />
            </Routes>
          </Suspense>
        </TransactionEditorProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
