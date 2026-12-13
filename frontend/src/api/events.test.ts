import { EMPTY_FILTERS } from '../domain/filters'
import { request } from './client'
import { fetchEvents, searchEvents } from './events'

vi.mock('./client')

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(request).mockResolvedValue([])
})

describe('fetchEvents', () => {
  it('loads the upcoming events', async () => {
    await fetchEvents()
    expect(request).toHaveBeenCalledWith('/api/events')
  })
})

describe('searchEvents', () => {
  it('calls the search endpoint with the backend parameter names', async () => {
    await searchEvents({
      ...EMPTY_FILTERS,
      name: 'rock',
      dateFrom: '2026-12-20',
      maxPrice: '2500',
    })
    expect(request).toHaveBeenCalledWith('/api/events/search', {
      query: { name: 'rock', date_from: '2026-12-20', max_price: '2500' },
    })
  })

  it('sends no blank parameters', async () => {
    await searchEvents({ ...EMPTY_FILTERS, name: '  rock ', venue: '   ' })
    expect(request).toHaveBeenCalledWith('/api/events/search', { query: { name: 'rock' } })
  })

  it('returns the events from the response', async () => {
    const events = [{ id: 1 }]
    vi.mocked(request).mockResolvedValue(events)
    await expect(searchEvents(EMPTY_FILTERS)).resolves.toBe(events)
  })
})