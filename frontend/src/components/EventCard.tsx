import type { EventItem } from '../api/types'
import { formatStart } from '../domain/dates'
import { formatMoney } from '../domain/money'
import { bookingBlockedReason } from '../domain/rules'
import { ArrowRightIcon, CalendarIcon, MapPinIcon } from './Icons'

function Availability({ event }: { event: EventItem }) {
  const reason = bookingBlockedReason(event)
  if (reason === 'started') {
    return (
      <span className="inline-flex items-center rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-300 ring-1 ring-inset ring-white/10">
        Started
      </span>
    )
  }
  if (reason === 'sold_out') {
    return (
      <span className="inline-flex items-center rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-300 ring-1 ring-inset ring-rose-500/25">
        Sold out
      </span>
    )
  }
  const seats = event.seats_available
  const lowSeats = seats <= 5
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        lowSeats
          ? 'bg-amber-500/15 text-amber-300 ring-amber-500/25'
          : 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/25'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${lowSeats ? 'bg-amber-400' : 'bg-emerald-400'}`} aria-hidden="true" />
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
  const blocked = reason !== null

  return (
    <li
      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-[#111318] transition-all duration-200 ring-1 ring-inset ring-white/4 ${
        blocked
          ? 'border-white/7 opacity-85'
          : 'border-white/10 hover:-translate-y-0.5 hover:border-violet-500/40 hover:shadow-xl hover:shadow-violet-950/20'
      }`}
    >
      <div
        aria-hidden="true"
        className={`h-1 w-full ${
          reason === 'sold_out'
            ? 'bg-rose-500/60'
            : reason === 'started'
              ? 'bg-zinc-700'
              : 'bg-linear-to-r from-violet-500 to-indigo-500'
        }`}
      />

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center rounded-md bg-violet-500/15 px-2.5 py-1 text-xs font-semibold text-violet-300 ring-1 ring-inset ring-violet-500/25">
            {event.category}
          </span>
          <span className="font-mono text-xs text-zinc-500">{event.code}</span>
        </div>

        <div className="space-y-2.5">
          <h2 className="font-display text-lg font-bold leading-snug tracking-tight text-white transition-colors group-hover:text-violet-200">
            {event.name}
          </h2>
          <div className="space-y-1.5 text-sm text-zinc-400">
            <p className="flex items-center gap-2">
              <MapPinIcon className="h-4 w-4 shrink-0 text-zinc-500" />
              <span className="truncate">{event.venue}</span>
            </p>
            <p className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 shrink-0 text-zinc-500" />
              <time dateTime={event.starts_at}>{formatStart(event.starts_at)}</time>
            </p>
          </div>
        </div>

        <div className="mt-auto space-y-3.5 border-t border-white/7 pt-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Price
              </span>
              <span className="font-display text-xl font-bold tabular-nums text-white">
                {formatMoney(event.ticket_price)}
              </span>
            </div>
            <Availability event={event} />
          </div>

          <button
            type="button"
            aria-label={`Book tickets for ${event.name}`}
            title={reason ? BLOCKED_TITLE[reason] : undefined}
            disabled={blocked}
            onClick={() => onBook(event)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 disabled:cursor-not-allowed disabled:bg-zinc-800/80 disabled:text-zinc-500 disabled:shadow-none"
          >
            <span>Book tickets</span>
            {!blocked && <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
          </button>
        </div>
      </div>
    </li>
  )
}