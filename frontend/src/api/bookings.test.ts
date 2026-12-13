import { bookTickets } from './bookings'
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