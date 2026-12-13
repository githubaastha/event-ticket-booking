import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { bookTickets } from '../api/bookings'
import { ApiError } from '../api/client'
import type { EventItem } from '../api/types'
import { BookingModal } from './BookingModal'

vi.mock('../api/bookings')

const EVENT: EventItem = {
  id: 1,
  code: 'EVT-001',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'Music',
  starts_at: '2099-12-20T23:30:00+05:30',
  ticket_price: '1500.00',
  seats_available: 3,
}

function renderModal() {
  const onClose = vi.fn()
  const onBooked = vi.fn()
  render(<BookingModal event={EVENT} onClose={onClose} onBooked={onBooked} />)
  return { onClose, onBooked, user: userEvent.setup() }
}

const input = () => screen.getByRole('spinbutton', { name: /number of tickets/i })
const increase = () => screen.getByRole('button', { name: /increase tickets/i })
const confirmButton = () => screen.getByRole('button', { name: /confirm booking/i })
const total = () => screen.getByTestId('booking-total')

beforeEach(() => {
  vi.resetAllMocks()
})

describe('BookingModal', () => {
  it('is a labelled modal dialog showing the event and its price', () => {
    renderModal()
    const dialog = screen.getByRole('dialog', { name: /book tickets/i })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveTextContent('Rock Night')
    expect(dialog).toHaveTextContent(/₹1,500\.00 per ticket/)
  })

  it('moves focus into the dialog when it opens', () => {
    renderModal()
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement)
  })

  it('starts with one ticket and its total', () => {
    renderModal()
    expect(input()).toHaveValue(1)
    expect(total()).toHaveTextContent('₹1,500.00')
  })

  it('updates the total as the ticket count changes', async () => {
    const { user } = renderModal()
    await user.click(increase())
    expect(input()).toHaveValue(2)
    expect(total()).toHaveTextContent('₹3,000.00')
  })

  it('does not allow more tickets than the seats left', async () => {
    const { user } = renderModal()
    await user.click(increase())
    await user.click(increase())
    await user.click(increase())
    expect(input()).toHaveValue(3)
    expect(increase()).toBeDisabled()
    expect(total()).toHaveTextContent('₹4,500.00')
  })

  it('books the chosen number of tickets', async () => {
    vi.mocked(bookTickets).mockResolvedValue({ event_id: 1, tickets: 2 })
    const { user } = renderModal()
    await user.click(increase())
    await user.click(confirmButton())
    expect(bookTickets).toHaveBeenCalledTimes(1)
    expect(bookTickets).toHaveBeenCalledWith(1, 2)
  })

  it('shows progress and locks the form while booking', async () => {
    vi.mocked(bookTickets).mockReturnValue(new Promise(() => {}))
    const { user } = renderModal()
    await user.click(confirmButton())
    expect(screen.getByRole('button', { name: /^booking/i })).toBeDisabled()
    expect(increase()).toBeDisabled()
  })

  it('shows a success message, tells the page, and offers Done', async () => {
    vi.mocked(bookTickets).mockResolvedValue({ event_id: 1, tickets: 2 })
    const { user, onBooked, onClose } = renderModal()
    await user.click(increase())
    await user.click(confirmButton())

    expect(await screen.findByRole('status')).toHaveTextContent(/booked 2 tickets for rock night/i)
    expect(onBooked).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /confirm booking/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /done/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('uses the singular for one ticket', async () => {
    vi.mocked(bookTickets).mockResolvedValue({ event_id: 1, tickets: 1 })
    const { user } = renderModal()
    await user.click(confirmButton())
    expect(await screen.findByRole('status')).toHaveTextContent(/booked 1 ticket for rock night/i)
  })

  it('shows the backend error and lets the user try again', async () => {
    vi.mocked(bookTickets).mockRejectedValue(new ApiError(400, 'Not enough seats available'))
    const { user, onBooked } = renderModal()
    await user.click(confirmButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('Not enough seats available')
    expect(confirmButton()).toBeEnabled()
    expect(onBooked).not.toHaveBeenCalled()
  })

  it('shows a generic message for an unexpected error', async () => {
    vi.mocked(bookTickets).mockRejectedValue(new Error('boom'))
    const { user } = renderModal()
    await user.click(confirmButton())
    expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i)
  })

  it('closes with the Cancel button', async () => {
    const { user, onClose } = renderModal()
    await user.click(screen.getByRole('button', { name: /^cancel$/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes when Escape is pressed', async () => {
    const { user, onClose } = renderModal()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})