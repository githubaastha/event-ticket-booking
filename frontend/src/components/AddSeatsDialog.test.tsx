import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { addSeats } from '../api/adminEvents'
import { ApiError } from '../api/client'
import type { EventItem } from '../api/types'
import { AddSeatsDialog } from './AddSeatsDialog'

vi.mock('../api/adminEvents')

const EVENT: EventItem = {
  id: 1,
  code: 'EVT-001',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'Music',
  starts_at: '2099-12-20T23:30:00+05:30',
  ticket_price: '1500.00',
  seats_available: 50,
}

function renderDialog() {
  const onClose = vi.fn()
  const onAdded = vi.fn()
  render(<AddSeatsDialog event={EVENT} onClose={onClose} onAdded={onAdded} />)
  return { onClose, onAdded, user: userEvent.setup() }
}

const input = () => screen.getByLabelText(/seats to add/i) as HTMLInputElement
const submitButton = () => screen.getByRole('button', { name: 'Add seats' })

beforeEach(() => {
  vi.resetAllMocks()
})

describe('AddSeatsDialog', () => {
  it('is a labelled modal dialog showing the event and its current seats', () => {
    renderDialog()
    const dialog = screen.getByRole('dialog', { name: /add seats/i })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveTextContent('Rock Night')
    expect(dialog).toHaveTextContent(/50 seats/i)
  })

  it('moves focus into the dialog when it opens', () => {
    renderDialog()
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement)
  })

  it('starts with an empty field', () => {
    renderDialog()
    expect(input()).toHaveValue('')
  })

  it('shows an error and does not call the API when the field is empty', async () => {
    const { user } = renderDialog()
    await user.click(submitButton())
    expect(screen.getByText(/is required/i)).toBeInTheDocument()
    expect(addSeats).not.toHaveBeenCalled()
  })

  it('shows an error and does not call the API when the value is not a whole number', async () => {
    const { user } = renderDialog()
    for (const bad of ['abc', '1.5']) {
      await user.clear(input())
      await user.type(input(), bad)
      await user.click(submitButton())
      expect(screen.getByText(/whole number/i)).toBeInTheDocument()
    }
    expect(addSeats).not.toHaveBeenCalled()
  })

  it('shows an error and does not call the API when the value is 0', async () => {
    const { user } = renderDialog()
    await user.type(input(), '0')
    await user.click(submitButton())
    expect(screen.getByText(/at least 1 seat/i)).toBeInTheDocument()
    expect(addSeats).not.toHaveBeenCalled()
  })

  it('adds the chosen number of seats', async () => {
    vi.mocked(addSeats).mockResolvedValue({ ...EVENT, seats_available: 75 })
    const { user } = renderDialog()
    await user.type(input(), '25')
    await user.click(submitButton())
    expect(addSeats).toHaveBeenCalledTimes(1)
    expect(addSeats).toHaveBeenCalledWith(1, 25)
  })

  it('shows progress and locks the form while adding', async () => {
    vi.mocked(addSeats).mockReturnValue(new Promise(() => {}))
    const { user } = renderDialog()
    await user.type(input(), '25')
    await user.click(submitButton())
    expect(screen.getByRole('button', { name: /^adding/i })).toBeDisabled()
    expect(input()).toBeDisabled()
  })

  it('shows a success message, tells the page, and offers Done', async () => {
    vi.mocked(addSeats).mockResolvedValue({ ...EVENT, seats_available: 75 })
    const { user, onAdded, onClose } = renderDialog()
    await user.type(input(), '25')
    await user.click(submitButton())

    expect(await screen.findByRole('status')).toHaveTextContent(/added 25 seats to rock night/i)
    expect(onAdded).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: 'Add seats' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /done/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('uses the singular for one seat', async () => {
    vi.mocked(addSeats).mockResolvedValue({ ...EVENT, seats_available: 51 })
    const { user } = renderDialog()
    await user.type(input(), '1')
    await user.click(submitButton())
    expect(await screen.findByRole('status')).toHaveTextContent(/added 1 seat to rock night/i)
  })

  it('shows the backend error and lets the admin try again', async () => {
    vi.mocked(addSeats).mockRejectedValue(new ApiError(400, 'Invalid number of seats'))
    const { user, onAdded } = renderDialog()
    await user.type(input(), '25')
    await user.click(submitButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid number of seats')
    expect(submitButton()).toBeEnabled()
    expect(onAdded).not.toHaveBeenCalled()
  })

  it('shows a generic message for an unexpected error', async () => {
    vi.mocked(addSeats).mockRejectedValue(new Error('boom'))
    const { user } = renderDialog()
    await user.type(input(), '25')
    await user.click(submitButton())
    expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i)
  })

  it('closes with the Cancel button', async () => {
    const { user, onClose } = renderDialog()
    await user.click(screen.getByRole('button', { name: /^cancel$/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes when Escape is pressed', async () => {
    const { user, onClose } = renderDialog()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})