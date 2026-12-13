import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { cancelBooking } from '../api/bookings'
import { ApiError } from '../api/client'
import type { Booking } from '../api/types'
import { CancelBookingDialog } from './CancelBookingDialog'

vi.mock('../api/bookings')

const BOOKING: Booking = {
  id: 7,
  event_id: 1,
  event_name: 'Rock Night',
  event_starts_at: '2099-12-20T23:30:00+05:30',
  tickets: 2,
  total_price: '3000.00',
  booked_at: '2026-12-13T10:00:00+05:30',
  status: 'confirmed',
}

function renderDialog() {
  const onClose = vi.fn()
  const onCancelled = vi.fn()
  render(<CancelBookingDialog booking={BOOKING} onClose={onClose} onCancelled={onCancelled} />)
  return { onClose, onCancelled, user: userEvent.setup() }
}

const yesButton = () => screen.getByRole('button', { name: /yes, cancel booking/i })
const keepButton = () => screen.getByRole('button', { name: /keep booking/i })

beforeEach(() => {
  vi.resetAllMocks()
})

describe('CancelBookingDialog', () => {
  it('asks for confirmation and names the booking', () => {
    renderDialog()
    const dialog = screen.getByRole('alertdialog', { name: /cancel this booking/i })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveTextContent('Rock Night')
    expect(dialog).toHaveTextContent('2 tickets')
    expect(dialog).toHaveTextContent(/cannot be undone/i)
  })

  it('moves focus into the dialog when it opens', () => {
    renderDialog()
    expect(screen.getByRole('alertdialog')).toContainElement(document.activeElement as HTMLElement)
  })

  it('does not cancel anything until the user confirms', () => {
    renderDialog()
    expect(cancelBooking).not.toHaveBeenCalled()
  })

  it('cancels the booking when the user confirms', async () => {
    vi.mocked(cancelBooking).mockResolvedValue({ id: 7, status: 'cancelled' })
    const { user } = renderDialog()
    await user.click(yesButton())
    expect(cancelBooking).toHaveBeenCalledTimes(1)
    expect(cancelBooking).toHaveBeenCalledWith(7)
  })

  it('keeps the booking and closes when the user chooses Keep booking', async () => {
    const { user, onClose } = renderDialog()
    await user.click(keepButton())
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(cancelBooking).not.toHaveBeenCalled()
  })

  it('closes without cancelling when Escape is pressed', async () => {
    const { user, onClose } = renderDialog()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(cancelBooking).not.toHaveBeenCalled()
  })

  it('shows progress and locks both buttons while cancelling', async () => {
    vi.mocked(cancelBooking).mockReturnValue(new Promise(() => {}))
    const { user } = renderDialog()
    await user.click(yesButton())
    expect(screen.getByRole('button', { name: /^cancelling/i })).toBeDisabled()
    expect(keepButton()).toBeDisabled()
  })

  it('shows a success message, tells the page, and offers Done', async () => {
    vi.mocked(cancelBooking).mockResolvedValue({ id: 7, status: 'cancelled' })
    const { user, onCancelled, onClose } = renderDialog()
    await user.click(yesButton())

    expect(await screen.findByRole('status')).toHaveTextContent(/booking cancelled for rock night/i)
    expect(onCancelled).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /yes, cancel booking/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /done/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('shows the backend error and lets the user try again', async () => {
    vi.mocked(cancelBooking).mockRejectedValue(new ApiError(400, 'Booking already cancelled'))
    const { user, onCancelled } = renderDialog()
    await user.click(yesButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('Booking already cancelled')
    expect(yesButton()).toBeEnabled()
    expect(keepButton()).toBeEnabled()
    expect(onCancelled).not.toHaveBeenCalled()
  })

  it('shows a generic message for an unexpected error', async () => {
    vi.mocked(cancelBooking).mockRejectedValue(new Error('boom'))
    const { user } = renderDialog()
    await user.click(yesButton())
    expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i)
  })
})