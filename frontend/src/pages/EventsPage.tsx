import { useEffect, useState } from 'react'
import { ApiError } from '../api/client'
import { fetchEvents, searchEvents } from '../api/events'
import type { EventItem } from '../api/types'
import { BookingModal } from '../components/BookingModal'
import { EventCard } from '../components/EventCard'
import { EventFilters } from '../components/EventFilters'
import { TicketIcon } from '../components/Icons'
import { EventGridSkeleton } from '../components/Skeletons'
import { hasActiveFilters, type EventFilters as Filters } from '../domain/filters'
import { bookingBlockedReason } from '../domain/rules'

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: EventItem[] }

export function EventsPage() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [query, setQuery] = useState<Filters | null>(null) // null means "show everything"
  const [attempt, setAttempt] = useState(0)
  const [booking, setBooking] = useState<EventItem | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = query && hasActiveFilters(query) ? searchEvents(query) : fetchEvents()
    load
      .then((events) => {
        if (!cancelled) setState({ status: 'ready', events })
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
  }, [query, attempt])

  function handleSearch(filters: Filters) {
    setState({ status: 'loading' })
    setQuery(filters)
    setAttempt((value) => value + 1)
  }

  function handleReset() {
    setState({ status: 'loading' })
    setQuery(null)
    setAttempt((value) => value + 1)
  }

  function retry() {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }

  // Refresh seat counts in the background: no loading state, so the list and the modal stay put.
  function handleBooked() {
    setAttempt((value) => value + 1)
  }

  const filtered = query !== null && hasActiveFilters(query)
  const bookableCount =
    state.status === 'ready'
      ? state.events.filter((item) => bookingBlockedReason(item) === null).length
      : null

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-white/8 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
            Events
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Upcoming events you can book right now with instant seat confirmation.
          </p>
        </div>
        {state.status === 'ready' && (
          <div className="inline-flex items-center gap-2.5 self-start rounded-full border border-white/10 bg-[#111318] px-3.5 py-1.5 text-xs sm:self-auto">
            <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
            <span className="font-semibold tabular-nums text-white">
              {bookableCount} {bookableCount === 1 ? 'event' : 'events'} available
            </span>
            <span className="text-zinc-500">·</span>
            <span className="text-zinc-400 tabular-nums">
              {state.events.length} {filtered ? 'matched' : 'total'}
            </span>
          </div>
        )}
      </div>

      <EventFilters onSearch={handleSearch} onReset={handleReset} disabled={state.status === 'loading'} />

      <div>
        {state.status === 'loading' && (
          <div>
            <p role="status" className="sr-only">
              Loading events…
            </p>
            <EventGridSkeleton />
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

        {state.status === 'ready' && state.events.length === 0 && (
          <div className="rounded-2xl border border-dashed border-white/15 bg-[#111318]/60 px-6 py-14 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/4 text-zinc-400">
              <TicketIcon className="h-6 w-6" />
            </div>
            {filtered ? (
              <>
                <p className="mt-4 font-display text-lg font-semibold text-white">No events match your filters</p>
                <p className="mt-1 text-sm text-zinc-400">Try adjusting your search criteria or clearing filters.</p>
              </>
            ) : (
              <>
                <p className="mt-4 font-display text-lg font-semibold text-white">No upcoming events</p>
                <p className="mt-1 text-sm text-zinc-400">Check back soon for new events.</p>
              </>
            )}
          </div>
        )}

        {state.status === 'ready' && state.events.length > 0 && (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {state.events.map((event) => (
              <EventCard key={event.id} event={event} onBook={setBooking} />
            ))}
          </ul>
        )}
      </div>

      {booking && (
        <BookingModal
          key={booking.id}
          event={booking}
          onClose={() => setBooking(null)}
          onBooked={handleBooked}
        />
      )}
    </section>
  )
}