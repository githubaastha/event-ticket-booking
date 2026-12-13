import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Role } from '../api/types'
import { useAuth } from './context'

/** Layout route: renders child routes only for signed-in users (optionally of one role). */
export function RequireAuth({ role }: { role?: Role }) {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <p role="status">Checking your session…</p>
  }
  if (status === 'anonymous') {
    // Remember where they were going so login can send them back.
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  if (role && user?.role !== role) {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}