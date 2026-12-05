import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { getProfile } from '../api/profileApi.js'
import { useAuth } from '../auth/authContext.js'
import AppShell from '../components/layout/AppShell.jsx'
import AboutYouForm from '../components/profile/AboutYouForm.jsx'
import AppearanceSetting from '../components/profile/AppearanceSetting.jsx'
import DeleteAccountSection from '../components/profile/DeleteAccountSection.jsx'
import DetailsForm from '../components/profile/DetailsForm.jsx'
import MoneySettingsForm from '../components/profile/MoneySettingsForm.jsx'
import PhotoSection from '../components/profile/PhotoSection.jsx'
import ProfileCard from '../components/profile/ProfileCard.jsx'
import SecuritySection from '../components/profile/SecuritySection.jsx'
import SmsImportSection from '../components/profile/SmsImportSection.jsx'
import Alert from '../components/ui/Alert.jsx'
import Spinner from '../components/ui/Spinner.jsx'

// The Profile list; each row opens /profile/<key>.
const SECTIONS = [
  { key: 'details', title: 'Personal details', hint: 'Name, email, phone and about you', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0' },
  { key: 'money', title: 'Money settings', hint: 'Monthly income and currency', icon: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z' },
  { key: 'appearance', title: 'Appearance', hint: 'Light, dark or match this device', icon: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z' },
  { key: 'security', title: 'Security', hint: 'Password, other devices and bank SMS import', icon: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z' },
]

function Icon({ d, className = 'size-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export default function ProfilePage() {
  const { section } = useParams()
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

  /** Every save returns the fresh profile; mirror name/email/photo into the header too. */
  function handleSaved(next) {
    setProfile(next)
    updateUser({ fullName: next.fullName, email: next.email, photoVersion: next.photoVersion, ageGroup: next.ageGroup })
  }

  const current = SECTIONS.find((s) => s.key === section)
  if (section && !current) return <Navigate to="/profile" replace />

  return (
    <AppShell>
      <title>{current ? `${current.title} · Paiso` : 'Profile · Paiso'}</title>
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
      {profile && !current && (
        <div className="space-y-6">
          <PhotoSection profile={profile} onChange={handleSaved} />
          <nav aria-label="Profile settings" className="overflow-hidden rounded-2xl border border-ink/10 bg-surface">
            <ul className="divide-y divide-ink/10">
              {SECTIONS.map((s) => (
                <li key={s.key}>
                  <Link
                    to={`/profile/${s.key}`}
                    className="flex items-center gap-4 px-5 py-4 hover:bg-brand-50 focus-visible:bg-brand-50 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-gold-400"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-accent">
                      <Icon d={s.icon} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-semibold text-ink">{s.title}</span>
                      <span className="block truncate text-sm text-muted">{s.hint}</span>
                    </span>
                    <Icon d="M9 6l6 6-6 6" className="size-5 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <button
            type="button"
            onClick={logout}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-ink/10 bg-surface text-base font-semibold text-accent hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-gold-400"
          >
            <Icon d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" />
            Log out
          </button>
          <ProfileCard id="delete-heading" title="Delete account" tone="danger">
            <DeleteAccountSection />
          </ProfileCard>
        </div>
      )}
      {profile && current && (
        <div className="space-y-6">
          <div>
            <Link to="/profile" className="inline-flex items-center gap-1 rounded-lg py-1 pr-2 text-base font-semibold text-accent hover:underline focus-visible:outline-3 focus-visible:outline-gold-400">
              <Icon d="M15 6l-6 6 6 6" /> Profile
            </Link>
            <h1 className="mt-2 text-2xl font-bold text-ink">{current.title}</h1>
          </div>
          {section === 'details' && (
            <>
              <ProfileCard id="details-heading" title="Personal details">
                <DetailsForm profile={profile} onSaved={handleSaved} />
              </ProfileCard>
              <ProfileCard id="about-heading" title="About you" description="Helps Paiso suggest what’s useful for you.">
                <AboutYouForm profile={profile} onSaved={handleSaved} />
              </ProfileCard>
            </>
          )}
          {section === 'money' && (
            <ProfileCard id="money-heading" title="Money settings" description="Used to work out Safe to spend and whether your goals fit your budget.">
              <MoneySettingsForm profile={profile} onSaved={handleSaved} />
            </ProfileCard>
          )}
          {section === 'appearance' && (
            <ProfileCard id="appearance-heading" title="Appearance" description="Saved on this device.">
              <AppearanceSetting />
            </ProfileCard>
          )}
          {section === 'security' && (
            <>
              <ProfileCard id="security-heading" title="Password and devices">
                <SecuritySection />
              </ProfileCard>
              <ProfileCard id="sms-heading" title="Bank SMS import" description="Log transactions automatically from your bank’s text messages (Android).">
                <SmsImportSection />
              </ProfileCard>
            </>
          )}
        </div>
      )}
    </AppShell>
  )
}
