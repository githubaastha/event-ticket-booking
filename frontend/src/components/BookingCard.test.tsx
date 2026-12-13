import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Booking } from '../api/types'
import { BookingCard } from './BookingCard'

const FUTURE = '2099-12-20T23:30:00+05:30'
const PAST = '2000-01-01T10:00:00+05:30'
const BOOKED_AT = '2026-12-13T10:00:00+05:30'

const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 7,
  event_id: 1,
  event_name: 'Rock Night',
  event_starts_at: FUTURE,
  tickets: 2,
  total_price: '3000.00',
  booked_at: BOOKED_AT,
  status: 'confirmed',
  ...overrides,
})

function renderCard(booking: Booking) {
  const onCancel = vi.fn()
  const { container } = render(
    <ul>
      <BookingCard booking={booking} onCancel={onCancel} />
    </ul>,
  )
  return { onCancel, container }
}

const cancelButton = () => screen.queryByRole('button', { name: 'Cancel booking for Rock Night' })

describe('BookingCard details', () => {
  it('shows the event, ticket count and total', () => {
    renderCard(makeBooking())
    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument()
    expect(screen.getByText('2 tickets')).toBeInTheDocument()
    expect(screen.getByText(/₹3,000\.00/)).toBeInTheDocument()
  })

  it('uses the singular for one ticket', () => {
    renderCard(makeBooking({ tickets: 1 }))
    expect(screen.getByText('1 ticket')).toBeInTheDocument()
  })

  it('renders the event start and the booking time as time elements', () => {
    const { container } = renderCard(makeBooking())
    const stamps = Array.from(container.querySelectorAll('time')).map((time) =>
      time.getAttribute('datetime'),
    )
    expect(stamps).toContain(FUTURE)
    expect(stamps).toContain(BOOKED_AT)
  })

  it('shows a Confirmed badge for a confirmed booking', () => {
    renderCard(makeBooking())
    expect(screen.getByText('Confirmed')).toBeInTheDocument()
    expect(screen.queryByText('Cancelled')).not.toBeInTheDocument()
  })

  it('shows a Cancelled badge for a cancelled booking', () => {
    renderCard(makeBooking({ status: 'cancelled' }))
    expect(screen.getByText('Cancelled')).toBeInTheDocument()
    expect(screen.queryByText('Confirmed')).not.toBeInTheDocument()
  })

  it('says so when a confirmed booking is for an event that has started', () => {
    renderCard(makeBooking({ event_starts_at: PAST }))
    expect(screen.getByText(/already started/i)).toBeInTheDocument()
  })
})

describe('BookingCard Cancel button', () => {
  it('is shown for a confirmed booking on an upcoming event', () => {
    renderCard(makeBooking())
    expect(cancelButton()).toBeInTheDocument()
    expect(cancelButton()).toBeEnabled()
  })

  it('calls onCancel with the booking when clicked', async () => {
    const booking = makeBooking()
    const { onCancel } = renderCard(booking)
    await userEvent.click(cancelButton()!)
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onCancel).toHaveBeenCalledWith(booking)
  })

  it('is not shown for an already cancelled booking', () => {
    renderCard(makeBooking({ status: 'cancelled' }))
    expect(cancelButton()).not.toBeInTheDocument()
  })

  it('is not shown once the event has started', () => {
    renderCard(makeBooking({ event_starts_at: PAST }))
    expect(cancelButton()).not.toBeInTheDocument()
  })

  it('is not shown for a cancelled booking on an event that has started', () => {
    renderCard(makeBooking({ status: 'cancelled', event_starts_at: PAST }))
    expect(cancelButton()).not.toBeInTheDocument()
  })
})