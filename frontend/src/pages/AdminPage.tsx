import { useEffect, useState } from 'react'
import { createEvent, updateEvent } from '../api/adminEvents'
import { ApiError } from '../api/client'
import { fetchEvents } from '../api/events'
import type { EventInput, EventItem } from '../api/types'
import { EventForm } from '../components/EventForm'
import { formatStart } from '../domain/dates'
import { formatMoney } from '../domain/money'

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: EventItem[] }

type FormMode = { kind: 'create' } | { kind: 'edit'; event: EventItem } | null

export function AdminPage() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [formMode, setFormMode] = useState<FormMode>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchEvents()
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
  }, [attempt])

  function retry() {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }

  function openForm(mode: FormMode) {
    setNotice(null)
    setFormMode(mode)
  }

  // Errors are not caught here: the form shows them and stays open.
  async function handleSubmit(input: EventInput) {
    if (formMode?.kind === 'edit') {
      await updateEvent(formMode.event.id, input)
      setNotice('Event updated.')
    } else {
      await createEvent(input)
      setNotice('Event created.')
    }
    setFormMode(null)
    setAttempt((value) => value + 1) // refresh the list in the background
  }

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-indigo-400">Manage events</h1>
          <p className="mt-1 text-sm text-slate-400">Create and update the upcoming events.</p>
        </div>
        {state.status === 'ready' && (
          <button
            type="button"
            onClick={() => openForm({ kind: 'create' })}
            className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/60"
          >
            New event
          </button>
        )}
      </div>

      {notice && (
        <p
          role="status"
          className="mt-6 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300"
        >
          {notice}
        </p>
      )}

      {formMode && (
        <div className="mt-6 space-y-3">
          <h2 className="text-xl font-semibold text-white">
            {formMode.kind === 'edit' ? 'Edit event' : 'New event'}
          </h2>
          <EventForm
            key={formMode.kind === 'edit' ? `edit-${formMode.event.id}` : 'new'}
            initial={formMode.kind === 'edit' ? formMode.event : undefined}
            onSubmit={handleSubmit}
            onCancel={() => setFormMode(null)}
          />
        </div>
      )}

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
            <p className="text-lg font-medium text-slate-200">No upcoming events</p>
            <p className="mt-1 text-sm text-slate-400">Use the New event button to create the first one.</p>
          </div>
        )}

        {state.status === 'ready' && state.events.length > 0 && (
          <ul className="space-y-3">
            {state.events.map((event) => (
              <li
                key={event.id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <p className="font-semibold text-white">{event.name}</p>
                  <p className="text-sm text-slate-400">
                    {`${event.code} · ${event.category} · ${event.venue}`}
                  </p>
                  <p className="text-sm text-slate-400">
                    <time dateTime={event.starts_at}>{formatStart(event.starts_at)}</time>
                    <span aria-hidden="true"> · </span>
                    <span>{formatMoney(event.ticket_price)}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{`${event.seats_available} seats`}</span>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Edit ${event.name}`}
                  onClick={() => openForm({ kind: 'edit', event })}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400/60"
                >
                  Edit
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}