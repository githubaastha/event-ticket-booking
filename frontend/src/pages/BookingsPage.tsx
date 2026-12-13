import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchMyBookings } from '../api/bookings'
import { ApiError } from '../api/client'
import type { Booking } from '../api/types'
import { BookingCard } from '../components/BookingCard'
import { CancelBookingDialog } from '../components/CancelBookingDialog'
import { TicketIcon } from '../components/Icons'
import { BookingListSkeleton } from '../components/Skeletons'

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

  const confirmedCount =
    state.status === 'ready'
      ? state.bookings.filter((b) => b.status === 'confirmed').length
      : 0

  return (
    <section className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/8  pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
            My Bookings
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">Your tickets, past and upcoming.</p>
        </div>
        {state.status === 'ready' && state.bookings.length > 0 && (
          <div className="flex items-center gap-3 self-start rounded-2xl border border-white/8 bg-[#111318] px-4 py-2.5 sm:self-auto">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-500/15 text-violet-400">
              <TicketIcon className="h-4 w-4" />
            </span>
            <div>
              <p className="font-display text-sm font-bold tabular-nums text-white">
                {confirmedCount} confirmed
              </p>
              <p className="text-xs text-zinc-500">
                {state.bookings.length} {state.bookings.length === 1 ? 'booking' : 'bookings'} total
              </p>
            </div>
          </div>
        )}
      </div>

      <div>
        {state.status === 'loading' && (
          <div>
            <p role="status" className="sr-only">
              Loading your bookings…
            </p>
            <BookingListSkeleton />
          </div>
        )}

        {state.status === 'error' && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
            <p role="alert" className="text-sm font-medium text-rose-200">
              {state.message}
            </p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            >
              Try again
            </button>
          </div>
        )}

        {state.status === 'ready' && state.bookings.length === 0 && (
          <div className="rounded-2xl border border-dashed border-white/15 bg-[#111318]/60 px-6 py-14 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/4 text-zinc-400">
              <TicketIcon className="h-6 w-6" />
            </div>
            <p className="mt-4 font-display text-lg font-semibold text-white">No bookings yet</p>
            <p className="mt-1 text-sm text-zinc-400">When you book tickets, they will show up here.</p>
            <Link
              to="/"
              className="mt-5 inline-flex items-center rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-violet-500"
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