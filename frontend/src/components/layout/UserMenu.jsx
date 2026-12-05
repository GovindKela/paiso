import { NavLink } from 'react-router'
import { useAuth } from '../../auth/authContext.js'
import { firstName } from '../../utils/format.js'
import Avatar from '../profile/Avatar.jsx'

/** Desktop header: avatar + first name, linking straight to Profile (Log out lives at the bottom of Profile). */
export default function UserMenu() {
  const { user } = useAuth()
  return (
    <NavLink
      to="/profile"
      aria-label={`Profile, ${user.fullName}`}
      className={({ isActive }) =>
        `flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-base font-semibold focus-visible:outline-3 focus-visible:outline-gold-400 ${
          isActive ? 'bg-brand-50 text-accent' : 'text-ink hover:bg-brand-50'
        }`
      }
    >
      <Avatar name={user.fullName} photoVersion={user.photoVersion} size="size-9" />
      {firstName(user.fullName)}
    </NavLink>
  )
}
