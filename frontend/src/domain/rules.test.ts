import {
  bookingBlockedReason,
  canBook,
  canCancel,
  clampTickets,
  hasStarted,
  validateTicketCount,
} from './rules'

const NOW = new Date('2026-12-13T12:00:00Z')
const FUTURE = '2026-12-20T18:00:00Z'
const PAST = '2026-12-01T18:00:00Z'

describe('hasStarted', () => {
  it('is false for a future event', () => {
    expect(hasStarted(FUTURE, NOW)).toBe(false)
  })

  it('is true for a past event', () => {
    expect(hasStarted(PAST, NOW)).toBe(true)
  })

  it('is true at the exact start time', () => {
    expect(hasStarted('2026-12-13T12:00:00Z', NOW)).toBe(true)
  })
})

describe('bookingBlockedReason', () => {
  it('is null for an upcoming event with seats', () => {
    expect(bookingBlockedReason({ starts_at: FUTURE, seats_available: 5 }, NOW)).toBeNull()
  })

  it('is "sold_out" when no seats are left', () => {
    expect(bookingBlockedReason({ starts_at: FUTURE, seats_available: 0 }, NOW)).toBe('sold_out')
  })

  it('treats negative seats as sold out', () => {
    expect(bookingBlockedReason({ starts_at: FUTURE, seats_available: -1 }, NOW)).toBe('sold_out')
  })

  it('is "started" when the event has already started', () => {
    expect(bookingBlockedReason({ starts_at: PAST, seats_available: 5 }, NOW)).toBe('started')
  })

  it('reports "started" when the event is both started and sold out', () => {
    expect(bookingBlockedReason({ starts_at: PAST, seats_available: 0 }, NOW)).toBe('started')
  })
})

describe('canBook', () => {
  it('is true for an upcoming event with seats', () => {
    expect(canBook({ starts_at: FUTURE, seats_available: 1 }, NOW)).toBe(true)
  })

  it('is false for sold-out or started events', () => {
    expect(canBook({ starts_at: FUTURE, seats_available: 0 }, NOW)).toBe(false)
    expect(canBook({ starts_at: PAST, seats_available: 10 }, NOW)).toBe(false)
  })
})

describe('validateTicketCount', () => {
  it('accepts 1 ticket when seats are available', () => {
    expect(validateTicketCount(1, 5)).toBeNull()
  })

  it('accepts exactly the number of seats available', () => {
    expect(validateTicketCount(5, 5)).toBeNull()
  })

  it('rejects zero tickets', () => {
    expect(validateTicketCount(0, 5)).toMatch(/at least 1/i)
  })

  it('rejects negative tickets', () => {
    expect(validateTicketCount(-2, 5)).toMatch(/at least 1/i)
  })

  it('rejects a fractional ticket count', () => {
    expect(validateTicketCount(1.5, 5)).toMatch(/whole number/i)
  })

  it('rejects NaN', () => {
    expect(validateTicketCount(Number.NaN, 5)).toMatch(/whole number/i)
  })

  it('rejects more tickets than seats available and names the limit', () => {
    expect(validateTicketCount(6, 5)).toMatch(/only 5/i)
  })

  it('reports sold out when there are no seats', () => {
    expect(validateTicketCount(1, 0)).toMatch(/sold out/i)
  })
})

describe('clampTickets', () => {
  it('raises values below 1 to 1', () => {
    expect(clampTickets(0, 5)).toBe(1)
    expect(clampTickets(-3, 5)).toBe(1)
  })

  it('lowers values above the maximum to the maximum', () => {
    expect(clampTickets(9, 5)).toBe(5)
  })

  it('keeps values already in range', () => {
    expect(clampTickets(3, 5)).toBe(3)
  })

  it('rounds fractions down', () => {
    expect(clampTickets(2.9, 5)).toBe(2)
  })

  it('falls back to 1 for NaN', () => {
    expect(clampTickets(Number.NaN, 5)).toBe(1)
  })
})

describe('canCancel', () => {
  it('is true for a confirmed booking on an upcoming event', () => {
    expect(canCancel('confirmed', FUTURE, NOW)).toBe(true)
  })

  it('is false for an already cancelled booking', () => {
    expect(canCancel('cancelled', FUTURE, NOW)).toBe(false)
  })

  it('is false once the event has started', () => {
    expect(canCancel('confirmed', PAST, NOW)).toBe(false)
  })

  it('is false at the exact start time', () => {
    expect(canCancel('confirmed', '2026-12-13T12:00:00Z', NOW)).toBe(false)
  })
})