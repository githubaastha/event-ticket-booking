import { useEffect, useId, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { TicketIcon, XIcon } from './Icons'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 ${
    isActive
      ? 'bg-violet-500/15 text-violet-300 ring-1 ring-inset ring-violet-500/25'
      : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100'
  }`

function getInitials(email: string): string {
  const local = email.split('@')[0] ?? email
  const letters = local.replace(/[^a-zA-Z0-9]/g, '')
  return (letters.slice(0, 2) || email.slice(0, 2)).toUpperCase()
}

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
    <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-4 px-4 py-3.5 sm:px-6 lg:px-8">
      <Link
        to="/"
        onClick={closeMenu}
        className="group flex items-center gap-2.5 text-base font-bold tracking-tight text-white"
      >
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-600 text-white shadow-sm shadow-violet-600/30 transition-transform duration-150 group-hover:scale-105">
          <TicketIcon className="h-4 w-4" />
        </span>
        <span className="font-display text-lg">Event Tickets</span>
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
            className="rounded-lg border border-white/10 p-2 text-zinc-300 transition hover:bg-white/6 focus:outline-none focus:ring-2 focus:ring-violet-500/50 md:hidden"
          >
            {open ? (
              <XIcon className="h-5 w-5" />
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>

          <nav
            id={menuId}
            aria-label="Main"
            data-open={open}
            className="hidden w-full flex-col gap-1.5 pt-3 data-[open=true]:flex md:flex md:w-auto md:flex-row md:items-center md:gap-1.5 md:pt-0"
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
                <div className="my-1.5 h-px bg-white/10 md:mx-2 md:my-0 md:h-5 md:w-px" aria-hidden="true" />
                <div className="flex items-center gap-2 px-3 py-1.5 md:px-1.5 md:py-0">
                  <span
                    title={user.email}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-500/20 font-display text-xs font-bold uppercase tracking-wider text-violet-200 ring-1 ring-inset ring-violet-500/35"
                  >
                    <span aria-hidden="true">{getInitials(user.email)}</span>
                    <span className="sr-only">{user.email}</span>
                  </span>
                  {user.role === 'admin' && (
                    <span className="rounded-md bg-violet-500/15 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-violet-300 ring-1 ring-inset ring-violet-500/25">
                      Admin
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    closeMenu()
                    logout()
                  }}
                  className="rounded-lg border border-white/10 bg-white/3 px-3 py-2 text-left text-sm font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/8 focus:outline-none focus:ring-2 focus:ring-violet-500/50 md:text-center"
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
                  className="rounded-lg bg-violet-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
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