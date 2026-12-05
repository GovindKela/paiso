import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../auth/authContext.js'
import { firstName } from '../../utils/format.js'
import Avatar from '../profile/Avatar.jsx'

const itemClass =
  'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-base font-semibold text-ink hover:bg-brand-50 focus-visible:bg-brand-50 focus-visible:outline-none'

/** Desktop header: avatar + first name, opening Profile / Log out. Closes on outside click, Esc or navigation. */
export default function UserMenu() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const firstItemRef = useRef(null)

  useEffect(() => {
    if (!open) return
    firstItemRef.current?.focus()
    function onPointerDown(e) {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="user-menu"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-base font-semibold text-ink hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-gold-400"
      >
        <Avatar name={user.fullName} photoVersion={user.photoVersion} size="size-9" />
        {firstName(user.fullName)}
        <svg viewBox="0 0 24 24" className={`size-4 text-muted transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div id="user-menu" role="menu" aria-label="Account" className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-ink/10 bg-surface p-1.5 shadow-lg">
          <Link ref={firstItemRef} to="/profile" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
            Profile
          </Link>
          <button type="button" role="menuitem" onClick={logout} className={`${itemClass} text-danger`}>
            Log out
          </button>
        </div>
      )}
    </div>
  )
}
