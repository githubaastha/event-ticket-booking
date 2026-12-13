import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchMyBookings } from '../api/bookings'
import { ApiError } from '../api/client'
import type { Booking } from '../api/types'
import { BookingCard } from '../components/BookingCard'
import { CancelBookingDialog } from '../components/CancelBookingDialog'

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; bookings: Booking[] }

export function BookingsPage() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [cancelling, setCancelling] = useState<Booking | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchMyBookings()
      .then((bookings) => {
        if (!cancelled) setState({ status: 'ready', bookings })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        const message =
          error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'
        setState({ status: 'error', message })
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  function retry() {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }

  // Refresh in the background: no loading state, so the list and the dialog stay put.
  function handleCancelled() {
    setAttempt((value) => value + 1)
  }

  return (
    <section>
      <h1 className="text-3xl font-bold tracking-tight text-indigo-400">My Bookings</h1>
      <p className="mt-1 text-sm text-slate-400">Your tickets, past and upcoming.</p>

      <div className="mt-6">
        {state.status === 'loading' && (
          <p role="status" className="text-slate-400">
            Loading your bookings…
          </p>
        )}

        {state.status === 'error' && (
          <div className="space-y-3">
            <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {state.message}
            </div>
            <button
              type="button"
              onClick={retry}
              className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/60"
            >
              Try again
            </button>
          </div>
        )}

        {state.status === 'ready' && state.bookings.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-700 px-6 py-12 text-center">
            <p className="text-lg font-medium text-slate-200">No bookings yet</p>
            <p className="mt-1 text-sm text-slate-400">When you book tickets, they will show up here.</p>
            <Link
              to="/"
              className="mt-4 inline-block rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400"
            >
              Browse events
            </Link>
          </div>
        )}

        {state.status === 'ready' && state.bookings.length > 0 && (
          <ul className="space-y-4">
            {state.bookings.map((booking) => (
              <BookingCard key={booking.id} booking={booking} onCancel={setCancelling} />
            ))}
          </ul>
        )}
      </div>

      {cancelling && (
        <CancelBookingDialog
          key={cancelling.id}
          booking={cancelling}
          onClose={() => setCancelling(null)}
          onCancelled={handleCancelled}
        />
      )}
    </section>
  )
}