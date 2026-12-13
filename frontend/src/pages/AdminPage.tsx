import { useEffect, useState } from 'react'
import { createEvent, updateEvent } from '../api/adminEvents'
import { ApiError } from '../api/client'
import { fetchEvents } from '../api/events'
import type { EventInput, EventItem } from '../api/types'
import { AddSeatsDialog } from '../components/AddSeatsDialog'
import { DeleteEventDialog } from '../components/DeleteEventDialog'
import { EventForm } from '../components/EventForm'
import {
  AlertTriangleIcon,
  CalendarIcon,
  CheckIcon,
  EditIcon,
  PlusIcon,
  TicketIcon,
  TrashIcon,
} from '../components/Icons'
import { formatStart } from '../domain/dates'
import { formatMoney } from '../domain/money'
import { bookingBlockedReason } from '../domain/rules'

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: EventItem[] }

type FormMode = { kind: 'create' } | { kind: 'edit'; event: EventItem } | null
type DialogMode = { kind: 'delete'; event: EventItem } | { kind: 'add-seats'; event: EventItem } | null

export function AdminPage() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [formMode, setFormMode] = useState<FormMode>(null)
  const [dialogMode, setDialogMode] = useState<DialogMode>(null)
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

  function refreshEvents() {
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
    refreshEvents()
  }

  const events = state.status === 'ready' ? state.events : []
  const bookableEvents = events.filter((item) => bookingBlockedReason(item) === null).length
  const unavailableEvents = events.length - bookableEvents

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/8 pb-6">
        <div>
          <span className="inline-flex items-center rounded-md bg-violet-500/15 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-violet-300 ring-1 ring-inset ring-violet-500/25">
            Admin Console
          </span>
          <h1 className="mt-2.5 font-display text-3xl font-extrabold tracking-tight text-white">
            Manage events
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Create, edit, and manage capacity for upcoming events.
          </p>
        </div>
        {state.status === 'ready' && (
          <button
            type="button"
            onClick={() => openForm({ kind: 'create' })}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          >
            <PlusIcon className="h-4 w-4" />
            <span>New event</span>
          </button>
        )}
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/20 text-emerald-400">
            <CheckIcon className="h-3 w-3" />
          </span>
          <span>{notice}</span>
        </div>
      )}

      {state.status === 'ready' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#111318] p-5 ring-1 ring-inset ring-white/4">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
              <span>Total events</span>
              <CalendarIcon className="h-4 w-4 text-violet-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums text-white">
              {events.length}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#111318] p-5 ring-1 ring-inset ring-white/4">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
              <span>Open for booking</span>
              <TicketIcon className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums text-white">
              {bookableEvents}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#111318] p-5 ring-1 ring-inset ring-white/4">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
              <span>Sold out / Started</span>
              <AlertTriangleIcon className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums text-white">
              {unavailableEvents}
            </p>
          </div>
        </div>
      )}

      {formMode && (
        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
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

      <div>
        {state.status === 'loading' && (
          <p role="status" className="text-sm text-zinc-400">
            Loading events…
          </p>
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
            <p className="font-display text-lg font-semibold text-white">No upcoming events</p>
            <p className="mt-1 text-sm text-zinc-400">Use the New event button to create the first one.</p>
          </div>
        )}

        {state.status === 'ready' && state.events.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111318] shadow-xl shadow-black/25 ring-1 ring-inset ring-white/4">
            <div
              aria-hidden="true"
              className="hidden border-b border-white/8 bg-[#0D0F14] px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-400 lg:grid lg:grid-cols-12 lg:items-center lg:gap-4"
            >
              <span className="lg:col-span-3">Event</span>
              <span className="lg:col-span-2">Category &amp; Venue</span>
              <span className="lg:col-span-2">Schedule</span>
              <span className="lg:col-span-1">Price</span>
              <span className="lg:col-span-1">Seats available</span>
              <span className="lg:col-span-3 lg:text-right">Actions</span>
            </div>
            <ul className="divide-y divide-white/6">
              {state.events.map((event) => {
                const reason = bookingBlockedReason(event)
                return (
                  <li
                    key={event.id}
                    className="grid grid-cols-1 gap-4 px-5 py-4 transition-colors hover:bg-white/2 lg:grid-cols-12 lg:items-center"
                  >
                    <div className="lg:col-span-3">
                      <p className="font-semibold text-white">{event.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-zinc-500">{event.code}</p>
                    </div>
                    <div className="lg:col-span-2">
                      <span className="inline-flex rounded-md bg-violet-500/15 px-2 py-0.5 text-xs font-medium text-violet-300">
                        {event.category}
                      </span>
                      <p className="mt-1 truncate text-xs text-zinc-400">{event.venue}</p>
                    </div>
                    <div className="text-sm text-zinc-300 lg:col-span-2">
                      <time dateTime={event.starts_at}>{formatStart(event.starts_at)}</time>
                    </div>
                    <div className="font-display text-sm font-semibold tabular-nums text-white lg:col-span-1">
                      {formatMoney(event.ticket_price)}
                    </div>
                    <div className="lg:col-span-1">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset ${
                          reason === 'sold_out'
                            ? 'bg-rose-500/15 text-rose-300 ring-rose-500/25'
                            : reason === 'started'
                              ? 'bg-zinc-800 text-zinc-300 ring-white/10'
                              : 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/25'
                        }`}
                      >
                        {`${event.seats_available} seats`}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 lg:col-span-3 lg:justify-end">
                      <button
                        type="button"
                        aria-label={`Add seats to ${event.name}`}
                        onClick={() => setDialogMode({ kind: 'add-seats', event })}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/3 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/8 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
                      >
                        <PlusIcon className="h-3.5 w-3.5" />
                        <span>Add seats</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${event.name}`}
                        onClick={() => openForm({ kind: 'edit', event })}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/3 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/8 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
                      >
                        <EditIcon className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${event.name}`}
                        onClick={() => setDialogMode({ kind: 'delete', event })}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:border-rose-500/50 hover:bg-rose-500/20 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>

      {dialogMode?.kind === 'delete' && (
        <DeleteEventDialog
          event={dialogMode.event}
          onClose={() => setDialogMode(null)}
          onDeleted={refreshEvents}
        />
      )}

      {dialogMode?.kind === 'add-seats' && (
        <AddSeatsDialog
          event={dialogMode.event}
          onClose={() => setDialogMode(null)}
          onAdded={refreshEvents}
        />
      )}
    </section>
  )
}