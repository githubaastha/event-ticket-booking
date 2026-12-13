import { createEvent, updateEvent } from './adminEvents'
import { request } from './client'
import type { EventInput } from './types'

vi.mock('./client')

const INPUT: EventInput = {
  code: 'EVT-001',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'Music',
  starts_at: '2099-12-20T18:00:00.000Z',
  ticket_price: '1500.00',
  seats_available: 50,
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('createEvent', () => {
  it('posts the event to the events endpoint', async () => {
    vi.mocked(request).mockResolvedValue({ id: 9, ...INPUT })
    await createEvent(INPUT)
    expect(request).toHaveBeenCalledWith('/api/events', { method: 'POST', body: INPUT })
  })

  it('returns the created event', async () => {
    const created = { id: 9, ...INPUT }
    vi.mocked(request).mockResolvedValue(created)
    await expect(createEvent(INPUT)).resolves.toBe(created)
  })
})

describe('updateEvent', () => {
  it('puts the event to its own endpoint', async () => {
    vi.mocked(request).mockResolvedValue({ id: 9, ...INPUT })
    await updateEvent(9, INPUT)
    expect(request).toHaveBeenCalledWith('/api/events/9', { method: 'PUT', body: INPUT })
  })

  it('returns the updated event', async () => {
    const updated = { id: 9, ...INPUT }
    vi.mocked(request).mockResolvedValue(updated)
    await expect(updateEvent(9, INPUT)).resolves.toBe(updated)
  })
})