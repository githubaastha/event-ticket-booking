import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { bookTickets } from '../api/bookings'
import { fetchEvents } from '../api/events'
import type { EventItem } from '../api/types'
import { EventsPage } from './EventsPage'

vi.mock('../api/events')
vi.mock('../api/bookings')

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

const bookButton = (name: string) => screen.getByRole('button', { name: `Book tickets for ${name}` })

beforeEach(() => {
  vi.resetAllMocks()
})

async function openPage(events: EventItem[]) {
  vi.mocked(fetchEvents).mockResolvedValueOnce(events)
  render(<EventsPage />)
  await screen.findByText(events[0].name)
  return userEvent.setup()
}

describe('EventsPage booking', () => {
  it('does not show the booking dialog at first', async () => {
    await openPage([makeEvent()])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens the booking dialog for the chosen event', async () => {
    const user = await openPage([
      makeEvent(),
      makeEvent({ id: 2, code: 'EVT-002', name: 'Food Fest' }),
    ])
    await user.click(bookButton('Food Fest'))
    expect(screen.getByRole('dialog', { name: /book tickets/i })).toHaveTextContent('Food Fest')
  })

  it('does not open the dialog for a sold-out event', async () => {
    const user = await openPage([makeEvent({ seats_available: 0 })])
    await user.click(bookButton('Rock Night'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes the dialog with Cancel', async () => {
    const user = await openPage([makeEvent()])
    await user.click(bookButton('Rock Night'))
    await user.click(screen.getByRole('button', { name: /^cancel$/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('reloads the events after a booking so the seat count updates', async () => {
    vi.mocked(bookTickets).mockResolvedValue({ event_id: 1, tickets: 2 })
    const user = await openPage([makeEvent({ seats_available: 50 })])
    vi.mocked(fetchEvents).mockResolvedValueOnce([makeEvent({ seats_available: 48 })])

    await user.click(bookButton('Rock Night'))
    await user.click(screen.getByRole('button', { name: /increase tickets/i }))
    await user.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(/booked 2 tickets/i)
    expect(await screen.findByText('48 seats left')).toBeInTheDocument()
    expect(fetchEvents).toHaveBeenCalledTimes(2)
  })

  it('keeps the success message visible while the list reloads, then closes with Done', async () => {
    vi.mocked(bookTickets).mockResolvedValue({ event_id: 1, tickets: 1 })
    const user = await openPage([makeEvent()])
    vi.mocked(fetchEvents).mockResolvedValueOnce([makeEvent({ seats_available: 49 })])

    await user.click(bookButton('Rock Night'))
    await user.click(screen.getByRole('button', { name: /confirm booking/i }))
    expect(await screen.findByRole('status')).toHaveTextContent(/booked 1 ticket/i)

    await user.click(screen.getByRole('button', { name: /done/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})