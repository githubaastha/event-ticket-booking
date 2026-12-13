import type { Booking } from '../api/types'
import { formatStart } from '../domain/dates'
import { formatMoney } from '../domain/money'
import { canCancel, hasStarted } from '../domain/rules'
import { CalendarIcon, TicketIcon } from './Icons'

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
    <li className="flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-[#111318] p-5 shadow-lg shadow-black/25 ring-1 ring-inset ring-white/4  transition hover:border-white/15 sm:flex-row sm:items-center sm:p-6">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-lg font-bold tracking-tight text-white">
            {booking.event_name}
          </h2>
          {confirmed ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-500/25">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              Confirmed
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-300 ring-1 ring-inset ring-white/10">
              Cancelled
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-zinc-400">
          <p className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 shrink-0 text-zinc-500" />
            <time dateTime={booking.event_starts_at}>{formatStart(booking.event_starts_at)}</time>
          </p>
          <p className="flex items-center gap-2">
            <TicketIcon className="h-4 w-4 shrink-0 text-zinc-500" />
            <span>{`${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'}`}</span>
          </p>
        </div>

        <p className="text-xs text-zinc-500">
          Booked on <time dateTime={booking.booked_at}>{formatStart(booking.booked_at)}</time>
        </p>

        {confirmed && started && (
          <p className="text-xs text-amber-300/80">
            This event has already started, so it can no longer be cancelled.
          </p>
        )}
      </div>

      <div className="flex flex-row items-center justify-between gap-4 border-t border-white/7 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="sm:text-right">
          <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Total paid
          </span>
          <span className="font-display text-xl font-bold tabular-nums text-white">
            {formatMoney(booking.total_price)}
          </span>
        </div>

        {cancellable && (
          <button
            type="button"
            aria-label={`Cancel booking for ${booking.event_name}`}
            onClick={() => onCancel(booking)}
            className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 transition hover:border-rose-500/50 hover:bg-rose-500/20 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
          >
            Cancel booking
          </button>
        )}
      </div>
    </li>
  )
}