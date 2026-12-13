import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { deleteEvent } from '../api/adminEvents'
import { ApiError } from '../api/client'
import type { EventItem } from '../api/types'
import { DeleteEventDialog } from './DeleteEventDialog'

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
  const onDeleted = vi.fn()
  render(<DeleteEventDialog event={EVENT} onClose={onClose} onDeleted={onDeleted} />)
  return { onClose, onDeleted, user: userEvent.setup() }
}

const yesButton = () => screen.getByRole('button', { name: /yes, delete event/i })
const keepButton = () => screen.getByRole('button', { name: /keep event/i })

beforeEach(() => {
  vi.resetAllMocks()
})

describe('DeleteEventDialog', () => {
  it('asks for confirmation and names the event', () => {
    renderDialog()
    const dialog = screen.getByRole('alertdialog', { name: /delete this event/i })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveTextContent('Rock Night')
    expect(dialog).toHaveTextContent(/cannot be undone/i)
  })

  it('moves focus into the dialog when it opens', () => {
    renderDialog()
    expect(screen.getByRole('alertdialog')).toContainElement(document.activeElement as HTMLElement)
  })

  it('does not delete anything until the admin confirms', () => {
    renderDialog()
    expect(deleteEvent).not.toHaveBeenCalled()
  })

  it('deletes the event when the admin confirms', async () => {
    vi.mocked(deleteEvent).mockResolvedValue(undefined)
    const { user } = renderDialog()
    await user.click(yesButton())
    expect(deleteEvent).toHaveBeenCalledTimes(1)
    expect(deleteEvent).toHaveBeenCalledWith(1)
  })

  it('keeps the event and closes when the admin chooses Keep event', async () => {
    const { user, onClose } = renderDialog()
    await user.click(keepButton())
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(deleteEvent).not.toHaveBeenCalled()
  })

  it('closes without deleting when Escape is pressed', async () => {
    const { user, onClose } = renderDialog()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(deleteEvent).not.toHaveBeenCalled()
  })

  it('shows progress and locks both buttons while deleting', async () => {
    vi.mocked(deleteEvent).mockReturnValue(new Promise(() => {}))
    const { user } = renderDialog()
    await user.click(yesButton())
    expect(screen.getByRole('button', { name: /^deleting/i })).toBeDisabled()
    expect(keepButton()).toBeDisabled()
  })

  it('shows a success message, tells the page, and offers Done', async () => {
    vi.mocked(deleteEvent).mockResolvedValue(undefined)
    const { user, onDeleted, onClose } = renderDialog()
    await user.click(yesButton())

    expect(await screen.findByRole('status')).toHaveTextContent(/rock night was deleted/i)
    expect(onDeleted).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /yes, delete event/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /done/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('shows the backend error and lets the admin try again', async () => {
    vi.mocked(deleteEvent).mockRejectedValue(new ApiError(404, 'Event not found'))
    const { user, onDeleted } = renderDialog()
    await user.click(yesButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('Event not found')
    expect(yesButton()).toBeEnabled()
    expect(keepButton()).toBeEnabled()
    expect(onDeleted).not.toHaveBeenCalled()
  })

  it('shows a generic message for an unexpected error', async () => {
    vi.mocked(deleteEvent).mockRejectedValue(new Error('boom'))
    const { user } = renderDialog()
    await user.click(yesButton())
    expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i)
  })
})