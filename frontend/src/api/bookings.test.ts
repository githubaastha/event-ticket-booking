import { bookTickets, cancelBooking, fetchMyBookings } from './bookings'
import { request } from './client'

vi.mock('./client')

beforeEach(() => {
  vi.resetAllMocks()
})

describe('bookTickets', () => {
  it('posts the ticket count to the event booking endpoint', async () => {
    vi.mocked(request).mockResolvedValue({ event_id: 5, tickets: 2 })
    await bookTickets(5, 2)
    expect(request).toHaveBeenCalledWith('/api/events/5/book', {
      method: 'POST',
      body: { tickets: 2 },
    })
  })

  it('returns the booking result', async () => {
    const result = { event_id: 5, tickets: 2 }
    vi.mocked(request).mockResolvedValue(result)
    await expect(bookTickets(5, 2)).resolves.toBe(result)
  })
})

describe('fetchMyBookings', () => {
  it('loads the signed-in user\'s bookings', async () => {
    const bookings = [{ id: 1 }]
    vi.mocked(request).mockResolvedValue(bookings)
    await expect(fetchMyBookings()).resolves.toBe(bookings)
    expect(request).toHaveBeenCalledWith('/api/bookings/me')
  })
})

describe('cancelBooking', () => {
  it('posts to the cancel endpoint of the booking', async () => {
    vi.mocked(request).mockResolvedValue({ id: 7, status: 'cancelled' })
    await cancelBooking(7)
    expect(request).toHaveBeenCalledWith('/api/bookings/7/cancel', { method: 'POST' })
  })

  it('returns the cancel result', async () => {
    const result = { id: 7, status: 'cancelled' }
    vi.mocked(request).mockResolvedValue(result)
    await expect(cancelBooking(7)).resolves.toBe(result)
  })
})