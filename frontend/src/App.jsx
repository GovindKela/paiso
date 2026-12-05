import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import AuthProvider from './auth/AuthProvider.jsx'
import { GuestOnly, RequireAuth } from './auth/RouteGuards.jsx'
import Spinner from './components/ui/Spinner.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import TransactionEditorProvider from './transactions/TransactionEditorProvider.jsx'

// Loaded on demand to keep the first download small: Activity pulls in the chart library, and the
// others are visited less often than Login and Home.
const ActivityPage = lazy(() => import('./pages/ActivityPage.jsx'))
const GoalsPage = lazy(() => import('./pages/GoalsPage.jsx'))
const LegalPage = lazy(() => import('./pages/LegalPage.jsx'))
const OnboardingPage = lazy(() => import('./pages/OnboardingPage.jsx'))
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'))
const SignupPage = lazy(() => import('./pages/SignupPage.jsx'))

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
              <Route path="/profile/:section" element={<RequireAuth><ProfilePage /></RequireAuth>} />
              <Route path="*" element={<Navigate to="/home" replace />} />
            </Routes>
          </Suspense>
        </TransactionEditorProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
