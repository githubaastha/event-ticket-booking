import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '../api/client'
import { fetchEvents, searchEvents } from '../api/events'
import type { EventItem } from '../api/types'
import { EventsPage } from './EventsPage'

vi.mock('../api/events')

const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: 'EVT-001',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'Music',
  starts_at: '2099-12-20T23:30:00+05:30',
  ticket_price: '1500.00',
  seats_available: 50,
  ...overrides,
})

const ROCK = makeEvent()
const FOOD = makeEvent({ id: 2, code: 'EVT-002', name: 'Food Fest', venue: 'Town Hall', category: 'Food' })

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(fetchEvents).mockResolvedValue([ROCK, FOOD])
})

async function openPage() {
  render(<EventsPage />)
  await screen.findByText('Rock Night')
  return userEvent.setup()
}

const searchButton = () => screen.getByRole('button', { name: 'Search' })

describe('EventsPage search', () => {
  it('searches with the entered filters and shows only the matches', async () => {
    vi.mocked(searchEvents).mockResolvedValue([ROCK])
    const user = await openPage()

    await user.type(screen.getByLabelText(/^name$/i), 'rock')
    await user.click(searchButton())

    await waitFor(() => expect(screen.queryByText('Food Fest')).not.toBeInTheDocument())
    expect(screen.getByText('Rock Night')).toBeInTheDocument()
    expect(searchEvents).toHaveBeenCalledWith(expect.objectContaining({ name: 'rock' }))
  })

  it('shows a loading message and disables Search while searching', async () => {
    vi.mocked(searchEvents).mockReturnValue(new Promise(() => {}))
    const user = await openPage()

    await user.type(screen.getByLabelText(/^name$/i), 'rock')
    await user.click(searchButton())

    expect(screen.getByRole('status')).toHaveTextContent(/loading events/i)
    expect(searchButton()).toBeDisabled()
  })

  it('shows a no-match message when the search finds nothing', async () => {
    vi.mocked(searchEvents).mockResolvedValue([])
    const user = await openPage()

    await user.type(screen.getByLabelText(/^name$/i), 'zzz')
    await user.click(searchButton())

    expect(await screen.findByText(/no events match/i)).toBeInTheDocument()
    expect(screen.queryByText(/no upcoming events/i)).not.toBeInTheDocument()
  })

  it('shows the error and retries the same search', async () => {
    vi.mocked(searchEvents)
      .mockRejectedValueOnce(new ApiError(0, 'Could not reach the server.'))
      .mockResolvedValueOnce([ROCK])
    const user = await openPage()

    await user.type(screen.getByLabelText(/^name$/i), 'rock')
    await user.click(searchButton())
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.')

    await user.click(screen.getByRole('button', { name: /try again/i }))

    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(searchEvents).toHaveBeenCalledTimes(2)
    expect(vi.mocked(searchEvents).mock.calls[1][0]).toEqual(vi.mocked(searchEvents).mock.calls[0][0])
  })

  it('loads all events instead of searching when no filter is filled in', async () => {
    const user = await openPage()
    await user.click(searchButton())

    await waitFor(() => expect(fetchEvents).toHaveBeenCalledTimes(2))
    expect(searchEvents).not.toHaveBeenCalled()
  })

  it('does not search while a filter is invalid', async () => {
    const user = await openPage()
    await user.type(screen.getByLabelText(/min price/i), '500')
    await user.type(screen.getByLabelText(/max price/i), '100')
    await user.click(searchButton())

    expect(screen.getByText(/at least the minimum/i)).toBeInTheDocument()
    expect(searchEvents).not.toHaveBeenCalled()
  })

  it('shows every event again after Clear filters', async () => {
    vi.mocked(searchEvents).mockResolvedValue([ROCK])
    const user = await openPage()

    await user.type(screen.getByLabelText(/^name$/i), 'rock')
    await user.click(searchButton())
    await waitFor(() => expect(screen.queryByText('Food Fest')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: /clear filters/i }))

    expect(await screen.findByText('Food Fest')).toBeInTheDocument()
    expect(fetchEvents).toHaveBeenCalledTimes(2)
    expect(screen.getByLabelText(/^name$/i)).toHaveValue('')
  })
})