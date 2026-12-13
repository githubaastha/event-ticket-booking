import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { cancelBooking, fetchMyBookings } from '../api/bookings'
import { ApiError } from '../api/client'
import type { Booking } from '../api/types'
import { BookingsPage } from './BookingsPage'

vi.mock('../api/bookings')

const FUTURE = '2099-12-20T23:30:00+05:30'
const PAST = '2000-01-01T10:00:00+05:30'

const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 7,
  event_id: 1,
  event_name: 'Rock Night',
  event_starts_at: FUTURE,
  tickets: 2,
  total_price: '3000.00',
  booked_at: '2026-12-13T10:00:00+05:30',
  status: 'confirmed',
  ...overrides,
})

const ROCK = makeBooking()
const FOOD = makeBooking({ id: 8, event_id: 2, event_name: 'Food Fest', status: 'cancelled' })
const OLD = makeBooking({ id: 9, event_id: 3, event_name: 'Old Gig', event_starts_at: PAST })

const card = (name: string) => screen.getByRole('heading', { name }).closest('li')!
const cancelButtons = () => screen.queryAllByRole('button', { name: /^cancel booking for/i })

function renderPage() {
  render(
    <MemoryRouter>
      <BookingsPage />
    </MemoryRouter>,
  )
}

async function openPage(bookings: Booking[]) {
  vi.mocked(fetchMyBookings).mockResolvedValueOnce(bookings)
  renderPage()
  await screen.findByText(bookings[0].event_name)
  return userEvent.setup()
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('BookingsPage states', () => {
  it('shows a loading message while bookings are being fetched', () => {
    vi.mocked(fetchMyBookings).mockReturnValue(new Promise(() => {}))
    renderPage()
    expect(screen.getByRole('heading', { name: /my bookings/i, level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/loading your bookings/i)
  })

  it('lists every booking once loaded', async () => {
    await openPage([ROCK, FOOD, OLD])
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(within(card('Food Fest')).getByText('Cancelled')).toBeInTheDocument()
    expect(within(card('Rock Night')).getByText('Confirmed')).toBeInTheDocument()
  })

  it('shows a friendly empty state with a link to the events', async () => {
    vi.mocked(fetchMyBookings).mockResolvedValue([])
    renderPage()
    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the error message with a retry button', async () => {
    vi.mocked(fetchMyBookings).mockRejectedValue(new ApiError(500, 'Request failed (500)'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Request failed (500)')
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
  })

  it('shows the list after a successful retry', async () => {
    vi.mocked(fetchMyBookings)
      .mockRejectedValueOnce(new ApiError(0, 'Could not reach the server.'))
      .mockResolvedValueOnce([ROCK])
    renderPage()
    await screen.findByRole('alert')

    await userEvent.click(screen.getByRole('button', { name: /try again/i }))

    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(fetchMyBookings).toHaveBeenCalledTimes(2)
  })

  it('shows a generic message for an unexpected error', async () => {
    vi.mocked(fetchMyBookings).mockRejectedValue(new Error('boom'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i)
  })
})

describe('BookingsPage cancel', () => {
  it('offers Cancel only on confirmed bookings for events that have not started', async () => {
    await openPage([ROCK, FOOD, OLD])
    const buttons = cancelButtons()
    expect(buttons).toHaveLength(1)
    expect(buttons[0]).toHaveAccessibleName('Cancel booking for Rock Night')
  })

  it('does not show the confirmation dialog at first', async () => {
    await openPage([ROCK])
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('asks for confirmation before cancelling', async () => {
    const user = await openPage([ROCK])
    await user.click(screen.getByRole('button', { name: 'Cancel booking for Rock Night' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Rock Night')
    expect(cancelBooking).not.toHaveBeenCalled()
  })

  it('keeps the booking when the user chooses Keep booking', async () => {
    const user = await openPage([ROCK])
    await user.click(screen.getByRole('button', { name: 'Cancel booking for Rock Night' }))
    await user.click(screen.getByRole('button', { name: /keep booking/i }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(cancelBooking).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Cancel booking for Rock Night' })).toBeInTheDocument()
  })

  it('cancels, reloads the bookings and removes the Cancel button', async () => {
    vi.mocked(cancelBooking).mockResolvedValue({ id: 7, status: 'cancelled' })
    const user = await openPage([ROCK])
    vi.mocked(fetchMyBookings).mockResolvedValueOnce([makeBooking({ status: 'cancelled' })])

    await user.click(screen.getByRole('button', { name: 'Cancel booking for Rock Night' }))
    await user.click(screen.getByRole('button', { name: /yes, cancel booking/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(/booking cancelled for rock night/i)
    expect(cancelBooking).toHaveBeenCalledWith(7)

    await user.click(screen.getByRole('button', { name: /done/i }))

    expect(await within(card('Rock Night')).findByText('Cancelled')).toBeInTheDocument()
    expect(cancelButtons()).toHaveLength(0)
    expect(fetchMyBookings).toHaveBeenCalledTimes(2)
  })
})