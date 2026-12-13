import type { EventItem } from '../api/types'
import { formatStart } from '../domain/dates'
import { formatMoney } from '../domain/money'
import { bookingBlockedReason } from '../domain/rules'

function Availability({ event }: { event: EventItem }) {
  const reason = bookingBlockedReason(event)
  if (reason === 'started') {
    return <span className="rounded-full bg-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-200">Started</span>
  }
  if (reason === 'sold_out') {
    return <span className="rounded-full bg-red-500/15 px-2.5 py-1 text-xs font-semibold text-red-300">Sold out</span>
  }
  const seats = event.seats_available
  return (
    <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
      {`${seats} ${seats === 1 ? 'seat' : 'seats'} left`}
    </span>
  )
}

const BLOCKED_TITLE = {
  started: 'This event has already started',
  sold_out: 'This event is sold out',
} as const

interface EventCardProps {
  event: EventItem
  onBook: (event: EventItem) => void
}

/** One event in the dashboard grid. */
export function EventCard({ event, onBook }: EventCardProps) {
  const reason = bookingBlockedReason(event)

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg shadow-black/20 transition hover:border-slate-700">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-full bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-300">
          {event.category}
        </span>
        <span className="text-xs text-slate-500">{event.code}</span>
      </div>

      <div>
        <h2 className="text-lg font-semibold leading-snug text-white">{event.name}</h2>
        <p className="mt-1 text-sm text-slate-400">
          <span aria-hidden="true">📍 </span>
          <span>{event.venue}</span>
        </p>
        <p className="mt-1 text-sm text-slate-400">
          <span aria-hidden="true">🗓️ </span>
          <time dateTime={event.starts_at}>{formatStart(event.starts_at)}</time>
        </p>
      </div>

      <div className="mt-auto space-y-3 border-t border-slate-800 pt-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-lg font-bold text-white">{formatMoney(event.ticket_price)}</span>
          <Availability event={event} />
        </div>
        <button
          type="button"
          aria-label={`Book tickets for ${event.name}`}
          title={reason ? BLOCKED_TITLE[reason] : undefined}
          disabled={reason !== null}
          onClick={() => onBook(event)}
          className="w-full rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/60 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
        >
          Book tickets
        </button>
      </div>
    </li>
  )
}