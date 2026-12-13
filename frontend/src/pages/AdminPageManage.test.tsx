import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { addSeats, deleteEvent } from '../api/adminEvents'
import { ApiError } from '../api/client'
import { fetchEvents } from '../api/events'
import type { EventItem } from '../api/types'
import { AdminPage } from './AdminPage'

vi.mock('../api/events')
vi.mock('../api/adminEvents')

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
})

async function openPage(events: EventItem[] = [ROCK, FOOD]) {
  vi.mocked(fetchEvents).mockResolvedValueOnce(events)
  render(<AdminPage />)
  await screen.findByRole('button', { name: /new event/i })
  return userEvent.setup()
}

describe('AdminPage row actions', () => {
  it('offers Delete and Add seats on every event', async () => {
    await openPage()
    expect(screen.getByRole('button', { name: 'Delete Rock Night' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete Food Fest' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add seats to Rock Night' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add seats to Food Fest' })).toBeInTheDocument()
  })

  it('shows no dialog at first', async () => {
    await openPage()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('AdminPage delete', () => {
  it('asks for confirmation before deleting', async () => {
    const user = await openPage()
    await user.click(screen.getByRole('button', { name: 'Delete Food Fest' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Food Fest')
    expect(deleteEvent).not.toHaveBeenCalled()
  })

  it('keeps the event when the admin chooses Keep event', async () => {
    const user = await openPage()
    await user.click(screen.getByRole('button', { name: 'Delete Rock Night' }))
    await user.click(screen.getByRole('button', { name: /keep event/i }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(deleteEvent).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Edit Rock Night' })).toBeInTheDocument()
  })

  it('deletes after confirmation, then reloads the list without the event', async () => {
    vi.mocked(deleteEvent).mockResolvedValue(undefined)
    const user = await openPage()
    vi.mocked(fetchEvents).mockResolvedValueOnce([FOOD])

    await user.click(screen.getByRole('button', { name: 'Delete Rock Night' }))
    await user.click(screen.getByRole('button', { name: /yes, delete event/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(/rock night was deleted/i)
    expect(deleteEvent).toHaveBeenCalledWith(1)

    await user.click(screen.getByRole('button', { name: /done/i }))

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Edit Rock Night' })).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('button', { name: 'Edit Food Fest' })).toBeInTheDocument()
    expect(fetchEvents).toHaveBeenCalledTimes(2)
  })

  it('keeps the dialog open and shows the backend error when deleting fails', async () => {
    vi.mocked(deleteEvent).mockRejectedValue(new ApiError(404, 'Event not found'))
    const user = await openPage()

    await user.click(screen.getByRole('button', { name: 'Delete Rock Night' }))
    await user.click(screen.getByRole('button', { name: /yes, delete event/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Event not found')
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(fetchEvents).toHaveBeenCalledTimes(1)
  })
})

describe('AdminPage add seats', () => {
  it('opens the dialog for the chosen event', async () => {
    const user = await openPage()
    await user.click(screen.getByRole('button', { name: 'Add seats to Food Fest' }))
    expect(screen.getByRole('dialog', { name: /add seats/i })).toHaveTextContent('Food Fest')
  })

  it('closes the dialog with Cancel and adds nothing', async () => {
    const user = await openPage()
    await user.click(screen.getByRole('button', { name: 'Add seats to Rock Night' }))
    await user.click(screen.getByRole('button', { name: /^cancel$/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(addSeats).not.toHaveBeenCalled()
  })

  it('adds the seats, then reloads the list with the new seat count', async () => {
    vi.mocked(addSeats).mockResolvedValue(makeEvent({ seats_available: 75 }))
    const user = await openPage()
    vi.mocked(fetchEvents).mockResolvedValueOnce([makeEvent({ seats_available: 75 }), FOOD])

    await user.click(screen.getByRole('button', { name: 'Add seats to Rock Night' }))
    await user.type(screen.getByLabelText(/seats to add/i), '25')
    await user.click(screen.getByRole('button', { name: 'Add seats' }))

    expect(await screen.findByRole('status')).toHaveTextContent(/added 25 seats to rock night/i)
    expect(addSeats).toHaveBeenCalledWith(1, 25)

    await user.click(screen.getByRole('button', { name: /done/i }))

    expect(await screen.findByText('75 seats')).toBeInTheDocument()
    expect(fetchEvents).toHaveBeenCalledTimes(2)
  })

  it('keeps the dialog open and shows the backend error when adding fails', async () => {
    vi.mocked(addSeats).mockRejectedValue(new ApiError(400, 'Invalid number of seats'))
    const user = await openPage()

    await user.click(screen.getByRole('button', { name: 'Add seats to Rock Night' }))
    await user.type(screen.getByLabelText(/seats to add/i), '25')
    await user.click(screen.getByRole('button', { name: 'Add seats' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid number of seats')
    expect(screen.getByRole('dialog', { name: /add seats/i })).toBeInTheDocument()
    expect(fetchEvents).toHaveBeenCalledTimes(1)
  })
})