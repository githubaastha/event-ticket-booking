import type { Booking } from '../api/types'
import { formatStart } from '../domain/dates'
import { formatMoney } from '../domain/money'
import { canCancel, hasStarted } from '../domain/rules'

interface BookingCardProps {
  booking: Booking
  onCancel: (booking: Booking) => void
}

/** One row of My Bookings. The Cancel button only exists when the booking can still be cancelled. */
export function BookingCard({ booking, onCancel }: BookingCardProps) {
  const cancellable = canCancel(booking.status, booking.event_starts_at)
  const confirmed = booking.status === 'confirmed'
  const started = hasStarted(booking.event_starts_at)

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg shadow-black/20 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-semibold text-white">{booking.event_name}</h2>
          {confirmed ? (
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
              Confirmed
            </span>
          ) : (
            <span className="rounded-full bg-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-200">
              Cancelled
            </span>
          )}
        </div>
        <p className="text-sm text-slate-400">
          <span aria-hidden="true">🗓️ </span>
          <time dateTime={booking.event_starts_at}>{formatStart(booking.event_starts_at)}</time>
        </p>
        <p className="text-sm text-slate-400">
          <span>{`${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'}`}</span>
          <span aria-hidden="true"> · </span>
          <span>{formatMoney(booking.total_price)}</span>
        </p>
        <p className="text-xs text-slate-500">
          Booked on <time dateTime={booking.booked_at}>{formatStart(booking.booked_at)}</time>
        </p>
        {confirmed && started && (
          <p className="text-xs text-slate-500">This event has already started, so it can no longer be cancelled.</p>
        )}
      </div>

      {cancellable && (
        <button
          type="button"
          aria-label={`Cancel booking for ${booking.event_name}`}
          onClick={() => onCancel(booking)}
          className="rounded-lg border border-red-500/50 px-4 py-2 text-sm font-semibold text-red-300 transition hover:bg-red-500/10 focus:outline-none focus:ring-2 focus:ring-red-400/50"
        >
          Cancel booking
        </button>
      )}
    </li>
  )
}