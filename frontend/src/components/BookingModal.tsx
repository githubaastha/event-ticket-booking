import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { bookTickets } from '../api/bookings'
import { ApiError } from '../api/client'
import type { EventItem } from '../api/types'
import { formatMoney, multiplyMoney } from '../domain/money'
import { validateTicketCount } from '../domain/rules'
import { TicketCounter } from './TicketCounter'

interface BookingModalProps {
  event: EventItem
  onClose: () => void
  /** Called once after a successful booking, so the page can refresh its data. */
  onBooked: () => void
}

export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const [tickets, setTickets] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bookedCount, setBookedCount] = useState<number | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  // Move focus into the dialog on open, and give it back to the Book button on close.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    dialogRef.current?.focus()
    return () => {
      if (previous && document.contains(previous)) previous.focus()
    }
  }, [])

  // Escape closes the dialog, except while a booking request is in flight.
  useEffect(() => {
    if (submitting) return
    const onKeyDown = (keyEvent: globalThis.KeyboardEvent) => {
      if (keyEvent.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [submitting, onClose])

  // Keep Tab inside the dialog.
  function trapTab(keyEvent: KeyboardEvent<HTMLDivElement>) {
    if (keyEvent.key !== 'Tab') return
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled])',
    )
    if (!focusable || focusable.length === 0) {
      keyEvent.preventDefault()
      return
    }
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement
    if (keyEvent.shiftKey && (active === first || active === dialogRef.current)) {
      keyEvent.preventDefault()
      last.focus()
    } else if (!keyEvent.shiftKey && active === last) {
      keyEvent.preventDefault()
      first.focus()
    }
  }

  async function confirm() {
    if (submitting) return
    const problem = validateTicketCount(tickets, event.seats_available)
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      await bookTickets(event.id, tickets)
      setBookedCount(tickets)
      onBooked()
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const done = bookedCount !== null

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
      onClick={(clickEvent) => {
        if (clickEvent.target === clickEvent.currentTarget && !submitting) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        tabIndex={-1}
        onKeyDown={trapTab}
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl outline-none"
      >
        <h2 id="booking-title" className="text-xl font-bold text-white">
          Book tickets
        </h2>
        <p className="mt-1 font-medium text-slate-200">{event.name}</p>
        <p className="text-sm text-slate-400">{`${formatMoney(event.ticket_price)} per ticket`}</p>

        {done ? (
          <div className="mt-6 space-y-4">
            <p
              role="status"
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300"
            >
              {`Booked ${bookedCount} ${bookedCount === 1 ? 'ticket' : 'tickets'} for ${event.name}.`}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-lg bg-indigo-500 px-4 py-2.5 font-semibold text-white hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/60"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <TicketCounter
                value={tickets}
                max={event.seats_available}
                onChange={setTickets}
                disabled={submitting}
              />
              <p className="text-sm text-slate-400">
                {`${event.seats_available} ${event.seats_available === 1 ? 'seat' : 'seats'} left`}
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-4">
              <span className="text-sm text-slate-400">Total</span>
              <span data-testid="booking-total" className="text-xl font-bold text-white">
                {formatMoney(multiplyMoney(event.ticket_price, tickets))}
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300"
              >
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="flex-1 rounded-lg border border-slate-700 px-4 py-2.5 font-medium text-slate-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400/60 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirm()}
                disabled={submitting}
                className="flex-1 rounded-lg bg-indigo-500 px-4 py-2.5 font-semibold text-white hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/60 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Booking…' : 'Confirm booking'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}