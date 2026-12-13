import { useEffect, useId, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../auth/context'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-indigo-500/15 text-indigo-300'
      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
  }`

/** Top navigation. Links depend on who is signed in; collapses into a toggle menu on small screens. */
export function Navbar() {
  const { user, status, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const closeMenu = () => setOpen(false)

  // Escape closes the mobile menu.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  const signedIn = status === 'authenticated' && user !== null

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4 py-3 sm:px-6">
      <Link
        to="/"
        onClick={closeMenu}
        className="flex items-center gap-2 text-lg font-bold tracking-tight text-white"
      >
        <span aria-hidden="true">🎟️</span>
        <span>Event Tickets</span>
      </Link>

      {/* While the session is being checked we show no links, to avoid a flash of the wrong ones. */}
      {status !== 'loading' && (
        <>
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((value) => !value)}
            className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400/60 md:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>

          <nav
            id={menuId}
            aria-label="Main"
            data-open={open}
            className="hidden w-full flex-col gap-1 pt-2 data-[open=true]:flex md:flex md:w-auto md:flex-row md:items-center md:gap-2 md:pt-0"
          >
            {signedIn ? (
              <>
                <NavLink to="/" end onClick={closeMenu} className={linkClass}>
                  Events
                </NavLink>
                <NavLink to="/bookings" onClick={closeMenu} className={linkClass}>
                  My Bookings
                </NavLink>
                {user.role === 'admin' && (
                  <NavLink to="/admin" onClick={closeMenu} className={linkClass}>
                    Admin
                  </NavLink>
                )}
                <span className="truncate px-3 py-2 text-sm text-slate-400 md:max-w-48">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    closeMenu()
                    logout()
                  }}
                  className="rounded-lg border border-slate-700 px-3 py-2 text-left text-sm font-medium text-slate-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400/60 md:text-center"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" onClick={closeMenu} className={linkClass}>
                  Sign in
                </NavLink>
                <NavLink
                  to="/register"
                  onClick={closeMenu}
                  className="rounded-lg bg-indigo-500 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-400"
                >
                  Create account
                </NavLink>
              </>
            )}
          </nav>
        </>
      )}
    </div>
  )
}