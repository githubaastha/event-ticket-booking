import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { bookTickets } from '../api/bookings'
import { ApiError } from '../api/client'
import type { EventItem } from '../api/types'
import { formatStart } from '../domain/dates'
import { formatMoney, multiplyMoney } from '../domain/money'
import { validateTicketCount } from '../domain/rules'
import { CalendarIcon, CheckIcon, MapPinIcon, TicketIcon, XIcon } from './Icons'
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
  const totalAmount = formatMoney(multiplyMoney(event.ticket_price, tickets))

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm"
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
        className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#111318] shadow-2xl shadow-black/60 outline-none ring-1 ring-inset ring-white/6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/8 bg-[#0D0F14] px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-500/15 text-violet-400 ring-1 ring-inset ring-violet-500/25">
              <TicketIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 id="booking-title" className="font-display text-lg font-bold text-white">
                Book tickets
              </h2>
              <p className="text-xs text-zinc-400">{`${formatMoney(event.ticket_price)} per ticket`}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/6 hover:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-violet-500/50 disabled:opacity-40"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <div className="rounded-2xl border border-white/8 bg-[#0C0E13] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-violet-500/15 px-2 py-0.5 text-[11px] font-semibold text-violet-300">
                {event.category}
              </span>
              <span className="font-mono text-xs text-zinc-500">{event.code}</span>
            </div>
            <p className="mt-2 font-display text-base font-bold text-white">{event.name}</p>
            <div className="mt-2 space-y-1 text-xs text-zinc-400">
              <p className="flex items-center gap-1.5">
                <MapPinIcon className="h-3.5 w-3.5 text-zinc-500" />
                <span>{event.venue}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5 text-zinc-500" />
                <span>{formatStart(event.starts_at)}</span>
              </p>
            </div>
          </div>

          {done ? (
            <div className="mt-6 space-y-4">
              <div
                role="status"
                className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200"
              >
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <CheckIcon className="h-3 w-3" />
                </span>
                <span>{`Booked ${bookedCount} ${bookedCount === 1 ? 'ticket' : 'tickets'} for ${event.name}.`}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
              >
                Done
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-white">Select quantity</p>
                  <p className="text-xs text-zinc-400">
                    {`${event.seats_available} ${event.seats_available === 1 ? 'seat' : 'seats'} left`}
                  </p>
                </div>
                <TicketCounter
                  value={tickets}
                  max={event.seats_available}
                  onChange={setTickets}
                  disabled={submitting}
                />
              </div>

              <div className="space-y-2 rounded-2xl border border-white/8  bg-[#0C0E13] p-4">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>
                    {`${formatMoney(event.ticket_price)} × ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`}
                  </span>
                  <span className="tabular-nums text-zinc-300">{totalAmount}</span>
                </div>
                <div className="flex items-center justify-between border-t border-white/7 pt-2.5">
                  <span className="text-sm font-medium text-zinc-300">Total</span>
                  <span data-testid="booking-total" className="font-display text-xl font-bold tabular-nums text-white">
                    {totalAmount}
                  </span>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300"
                >
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="flex-1 rounded-xl border border-white/10 bg-white/3 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/8 focus:outline-none focus:ring-2 focus:ring-violet-500/50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirm()}
                  disabled={submitting}
                  className="flex-1 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Booking…' : 'Confirm booking'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}