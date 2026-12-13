import { useEffect, useState } from 'react'
import { ApiError } from '../api/client'
import { fetchEvents, searchEvents } from '../api/events'
import type { EventItem } from '../api/types'
import { BookingModal } from '../components/BookingModal'
import { EventCard } from '../components/EventCard'
import { EventFilters } from '../components/EventFilters'
import { hasActiveFilters, type EventFilters as Filters } from '../domain/filters'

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

  return (
    <section>
      <h1 className="text-3xl font-bold tracking-tight text-indigo-400">Events</h1>
      <p className="mt-1 text-sm text-slate-400">Upcoming events you can book right now.</p>

      <div className="mt-6">
        <EventFilters onSearch={handleSearch} onReset={handleReset} disabled={state.status === 'loading'} />
      </div>

      <div className="mt-6">
        {state.status === 'loading' && (
          <p role="status" className="text-slate-400">
            Loading events…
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

        {state.status === 'ready' && state.events.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-700 px-6 py-12 text-center">
            {filtered ? (
              <>
                <p className="text-lg font-medium text-slate-200">No events match your filters</p>
                <p className="mt-1 text-sm text-slate-400">Try changing or clearing them.</p>
              </>
            ) : (
              <>
                <p className="text-lg font-medium text-slate-200">No upcoming events</p>
                <p className="mt-1 text-sm text-slate-400">Check back soon for new events.</p>
              </>
            )}
          </div>
        )}

        {state.status === 'ready' && state.events.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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