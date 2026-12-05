import { NavLink } from 'react-router'
import { useTransactionEditor } from '../../transactions/transactionEditor.js'

const ICON_PATHS = {
  home: 'M4 11 12 4l8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1v-9z',
  activity: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  add: 'M12 5v14M5 12h14',
  goals: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
}

function NavIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}

const tabClass = ({ isActive }) =>
  `flex flex-1 flex-col items-center gap-1 py-2 text-xs font-semibold ${isActive ? 'text-accent' : 'text-muted'}`

function Tab({ to, icon, label }) {
  return (
    <NavLink to={to} className={tabClass}>
      <NavIcon name={icon} />
      {label}
    </NavLink>
  )
}


/** Mobile-only tab bar, the shape the mobile app will have. */
export default function BottomNav() {
  const { openAdd } = useTransactionEditor()
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 border-t border-ink/10 bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className="mx-auto flex max-w-md items-stretch">
        <Tab to="/home" icon="home" label="Home" />
        <Tab to="/activity" icon="activity" label="Activity" />
        <div className="flex flex-1 items-center justify-center">
          <button
            type="button"
            onClick={openAdd}
            aria-label="Add transaction"
            className="flex size-12 items-center justify-center rounded-full bg-brand-700 text-white hover:bg-brand-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
          >
            <NavIcon name="add" />
          </button>
        </div>
        <Tab to="/goals" icon="goals" label="Goals" />
        <Tab to="/profile" icon="profile" label="Profile" />
      </div>
    </nav>
  )
}
