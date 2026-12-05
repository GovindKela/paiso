import { useEffect, useState } from 'react'
import { getProfile } from '../api/profileApi.js'
import { useAuth } from '../auth/authContext.js'
import AppShell from '../components/layout/AppShell.jsx'
import AboutYouForm from '../components/profile/AboutYouForm.jsx'
import FixedExpensesSection from '../components/profile/FixedExpensesSection.jsx'
import AppearanceSetting from '../components/profile/AppearanceSetting.jsx'
import DeleteAccountSection from '../components/profile/DeleteAccountSection.jsx'
import DetailsForm from '../components/profile/DetailsForm.jsx'
import MoneySettingsForm from '../components/profile/MoneySettingsForm.jsx'
import PhotoSection from '../components/profile/PhotoSection.jsx'
import ProfileCard from '../components/profile/ProfileCard.jsx'
import SecuritySection from '../components/profile/SecuritySection.jsx'
import Alert from '../components/ui/Alert.jsx'
import Spinner from '../components/ui/Spinner.jsx'

export default function ProfilePage() {
  const { logout, updateUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    getProfile()
      .then((p) => active && setProfile(p))
      .catch((e) => {
        if (!active) return
        if (e.status === 401) logout()
        else setError(e.message)
      })
    return () => {
      active = false
    }
  }, [reloadKey, logout])

  // Deep links like /profile#money scroll to that section once it has rendered.
  useEffect(() => {
    if (profile && window.location.hash) document.querySelector(window.location.hash)?.scrollIntoView()
  }, [profile])

  /** Every save returns the fresh profile; mirror name/email/photo into the header too. */
  function handleSaved(next) {
    setProfile(next)
    updateUser({ fullName: next.fullName, email: next.email, photoVersion: next.photoVersion, ageGroup: next.ageGroup })
  }

  return (
    <AppShell>
      <title>Profile · Paiso</title>
      {error && (
        <Alert>
          {error}{' '}
          <button type="button" onClick={() => { setError(''); setReloadKey((k) => k + 1) }} className="font-bold underline underline-offset-4">
            Try again
          </button>
        </Alert>
      )}
      {!profile && !error && (
        <div className="flex justify-center py-16">
          <Spinner label="Loading your profile" />
        </div>
      )}
      {profile && (
        <div className="space-y-6">
          <PhotoSection profile={profile} onChange={handleSaved} />
          <ProfileCard id="details-heading" title="Personal details">
            <DetailsForm profile={profile} onSaved={handleSaved} />
          </ProfileCard>
          <div id="about" className="scroll-mt-6">
            <ProfileCard id="about-heading" title="About you" description="Helps Paiso suggest what’s useful for you.">
              <AboutYouForm profile={profile} onSaved={handleSaved} />
            </ProfileCard>
          </div>
          <div id="money" className="scroll-mt-6">
          <ProfileCard id="money-heading" title="Money settings" description="Used to work out Safe to spend and whether your goals fit your budget.">
            <MoneySettingsForm profile={profile} onSaved={handleSaved} />
          </ProfileCard>
          </div>
          <div id="fixed" className="scroll-mt-6">
            <ProfileCard id="fixed-heading" title="Fixed monthly expenses" description="Rent, bills, EMIs and fees that come every month. They’re set aside before Safe to spend.">
              <FixedExpensesSection currency={profile.currency} />
            </ProfileCard>
          </div>
          <ProfileCard id="appearance-heading" title="Appearance" description="Saved on this device.">
            <AppearanceSetting />
          </ProfileCard>
          <ProfileCard id="security-heading" title="Security">
            <SecuritySection />
          </ProfileCard>
          <ProfileCard id="delete-heading" title="Delete account" tone="danger">
            <DeleteAccountSection />
          </ProfileCard>
        </div>
      )}
    </AppShell>
  )
}
