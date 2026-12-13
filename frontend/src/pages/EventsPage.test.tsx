import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '../api/client'
import { fetchEvents } from '../api/events'
import type { EventItem } from '../api/types'
import { EventsPage } from './EventsPage'

vi.mock('../api/events')

const FUTURE = '2099-12-20T23:30:00+05:30'
const PAST = '2000-01-01T10:00:00+05:30'

const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: 'EVT-001',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'Music',
  starts_at: FUTURE,
  ticket_price: '1500.00',
  seats_available: 50,
  ...overrides,
})

const card = (name: string) => screen.getByRole('heading', { name }).closest('li')!

beforeEach(() => {
  vi.resetAllMocks()
})

describe('EventsPage loading', () => {
  it('shows a loading message while events are being fetched', () => {
    vi.mocked(fetchEvents).mockReturnValue(new Promise(() => {}))
    render(<EventsPage />)
    expect(screen.getByRole('heading', { name: /events/i, level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/loading events/i)
  })

  it('removes the loading message once events arrive', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([makeEvent()])
    render(<EventsPage />)
    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('fetches events once on mount', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([])
    render(<EventsPage />)
    await screen.findByText(/no upcoming events/i)
    expect(fetchEvents).toHaveBeenCalledTimes(1)
  })
})

describe('EventsPage list', () => {
  it('shows the details of each event', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([
      makeEvent(),
      makeEvent({ id: 2, code: 'EVT-002', name: 'Food Fest', venue: 'Town Hall', category: 'Food' }),
    ])
    render(<EventsPage />)
    await screen.findByText('Rock Night')

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    const rock = within(card('Rock Night'))
    expect(rock.getByText('City Arena')).toBeInTheDocument()
    expect(rock.getByText('Music')).toBeInTheDocument()
    expect(rock.getByText('EVT-001')).toBeInTheDocument()
    expect(rock.getByText(/1,500\.00/)).toBeInTheDocument()
    expect(card('Food Fest')).toHaveTextContent('Town Hall')
  })

  it('renders the start time as a machine-readable time element', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([makeEvent()])
    render(<EventsPage />)
    await screen.findByText('Rock Night')
    const time = card('Rock Night').querySelector('time')
    expect(time).toHaveAttribute('datetime', FUTURE)
  })

  it('shows how many seats are left', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([makeEvent({ seats_available: 50 })])
    render(<EventsPage />)
    await screen.findByText('Rock Night')
    expect(within(card('Rock Night')).getByText('50 seats left')).toBeInTheDocument()
  })

  it('uses the singular for one seat', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([makeEvent({ seats_available: 1 })])
    render(<EventsPage />)
    await screen.findByText('Rock Night')
    expect(within(card('Rock Night')).getByText('1 seat left')).toBeInTheDocument()
  })

  it('marks a sold-out event instead of showing seats left', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([makeEvent({ seats_available: 0 })])
    render(<EventsPage />)
    await screen.findByText('Rock Night')
    const rock = within(card('Rock Night'))
    expect(rock.getByText('Sold out')).toBeInTheDocument()
    expect(rock.queryByText(/seats? left/i)).not.toBeInTheDocument()
  })

  it('marks an event that has already started', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([makeEvent({ starts_at: PAST })])
    render(<EventsPage />)
    await screen.findByText('Rock Night')
    const rock = within(card('Rock Night'))
    expect(rock.getByText('Started')).toBeInTheDocument()
    expect(rock.queryByText(/seats? left/i)).not.toBeInTheDocument()
  })

  it('shows Started, not Sold out, when both apply', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([makeEvent({ starts_at: PAST, seats_available: 0 })])
    render(<EventsPage />)
    await screen.findByText('Rock Night')
    const rock = within(card('Rock Night'))
    expect(rock.getByText('Started')).toBeInTheDocument()
    expect(rock.queryByText('Sold out')).not.toBeInTheDocument()
  })
})

describe('EventsPage empty state', () => {
  it('shows a friendly message when there are no events', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([])
    render(<EventsPage />)
    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('EventsPage error state', () => {
  it('shows the error message with a retry button', async () => {
    vi.mocked(fetchEvents).mockRejectedValue(new ApiError(500, 'Request failed (500)'))
    render(<EventsPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Request failed (500)')
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
    expect(screen.queryByText(/no upcoming events/i)).not.toBeInTheDocument()
  })

  it('shows the list after a successful retry', async () => {
    vi.mocked(fetchEvents)
      .mockRejectedValueOnce(new ApiError(0, 'Could not reach the server.'))
      .mockResolvedValueOnce([makeEvent()])
    render(<EventsPage />)
    await screen.findByRole('alert')

    await userEvent.click(screen.getByRole('button', { name: /try again/i }))

    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(fetchEvents).toHaveBeenCalledTimes(2)
  })

  it('shows a generic message for an unexpected error', async () => {
    vi.mocked(fetchEvents).mockRejectedValue(new Error('boom'))
    render(<EventsPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i)
  })
})