import { NavLink } from 'react-router'
import { useAuth } from '../../auth/authContext.js'
import BrandLogo from '../BrandLogo.jsx'
import BottomNav from './BottomNav.jsx'
import UserMenu from './UserMenu.jsx'

const desktopLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-base font-semibold focus-visible:outline-3 focus-visible:outline-gold-400 ${
    isActive ? 'bg-brand-50 text-accent' : 'text-muted hover:text-ink'
  }`

/** Header (logo, nav, account menu) + mobile bottom nav around every signed-in page. */
export default function AppShell({ width = 'max-w-2xl', children }) {
  const { logout } = useAuth()

  return (
    <div className="min-h-svh pb-24 md:pb-10">
      <header className="border-b border-ink/10 bg-surface">
        <div className={`mx-auto flex ${width} items-center justify-between gap-6 px-5 py-3`}>
          <div className="flex items-center gap-8">
            <BrandLogo />
            <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
              <NavLink to="/home" className={desktopLinkClass}>Home</NavLink>
              <NavLink to="/activity" className={desktopLinkClass}>Activity</NavLink>
              <NavLink to="/goals" className={desktopLinkClass}>Goals</NavLink>
            </nav>
          </div>
          <div className="hidden md:block">
            <UserMenu />
          </div>
          {/* Phones: Profile lives in the bottom nav; keep a direct log out here. */}
          <button
            type="button"
            onClick={logout}
            className="rounded-lg px-3 py-2 text-base font-semibold text-accent hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-gold-400 md:hidden"
          >
            Log out
          </button>
        </div>
      </header>

      <main className={`mx-auto ${width} px-5 pt-6`}>{children}</main>

      <BottomNav />
    </div>
  )
}
