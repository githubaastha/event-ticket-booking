import type { BookingStatus } from '../api/types'

/** The only event fields the booking rules depend on. */
export interface BookableEvent {
  starts_at: string
  seats_available: number
}

export type BlockedReason = 'sold_out' | 'started'

/** An event has started once its start time is now or in the past. */
export function hasStarted(startsAt: string, now: Date = new Date()): boolean {
  return new Date(startsAt).getTime() <= now.getTime()
}

/**
 * Why the Book button must be disabled, or null if booking is allowed.
 * A started event wins over sold out: it is the more final of the two.
 */
export function bookingBlockedReason(
  event: BookableEvent,
  now: Date = new Date(),
): BlockedReason | null {
  if (hasStarted(event.starts_at, now)) return 'started'
  if (event.seats_available < 1) return 'sold_out'
  return null
}

export function canBook(event: BookableEvent, now: Date = new Date()): boolean {
  return bookingBlockedReason(event, now) === null
}

/**
 * Validates a requested ticket count against the seats left.
 * Returns an error message, or null when the count is valid.
 */
export function validateTicketCount(tickets: number, seatsAvailable: number): string | null {
  if (seatsAvailable < 1) return 'This event is sold out.'
  if (!Number.isInteger(tickets)) return 'Tickets must be a whole number.'
  if (tickets < 1) return 'Select at least 1 ticket.'
  if (tickets > seatsAvailable) {
    return `Only ${seatsAvailable} ${seatsAvailable === 1 ? 'seat is' : 'seats are'} left.`
  }
  return null
}

/** Keeps the ticket counter between 1 and the seats available. */
export function clampTickets(value: number, max: number): number {
  if (Number.isNaN(value)) return 1
  return Math.min(Math.max(1, Math.floor(value)), Math.max(1, max))
}

/** Only a confirmed booking for an event that has not started can be cancelled. */
export function canCancel(
  status: BookingStatus,
  eventStartsAt: string,
  now: Date = new Date(),
): boolean {
  return status === 'confirmed' && !hasStarted(eventStartsAt, now)
}