import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createEvent, updateEvent } from '../api/adminEvents'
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

const field = (label: RegExp) => screen.getByLabelText(label) as HTMLInputElement

beforeEach(() => {
  vi.resetAllMocks()
})

async function openPage(events: EventItem[] = [ROCK, FOOD]) {
  vi.mocked(fetchEvents).mockResolvedValueOnce(events)
  render(<AdminPage />)
  await screen.findByRole('button', { name: /new event/i })
  return userEvent.setup()
}

describe('AdminPage states', () => {
  it('shows a loading message while events are being fetched', () => {
    vi.mocked(fetchEvents).mockReturnValue(new Promise(() => {}))
    render(<AdminPage />)
    expect(screen.getByRole('heading', { name: /manage events/i, level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/loading events/i)
  })

  it('lists the events with an Edit button each', async () => {
    await openPage()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Edit Rock Night' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit Food Fest' })).toBeInTheDocument()
  })

  it('shows an empty state but still lets the admin create an event', async () => {
    vi.mocked(fetchEvents).mockResolvedValue([])
    render(<AdminPage />)
    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /new event/i })).toBeInTheDocument()
  })

  it('shows the error message and retries', async () => {
    vi.mocked(fetchEvents)
      .mockRejectedValueOnce(new ApiError(0, 'Could not reach the server.'))
      .mockResolvedValueOnce([ROCK])
    render(<AdminPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.')

    await userEvent.click(screen.getByRole('button', { name: /try again/i }))

    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(fetchEvents).toHaveBeenCalledTimes(2)
  })
})

describe('AdminPage create', () => {
  it('does not show the form at first', async () => {
    await openPage()
    expect(screen.queryByRole('heading', { name: /new event/i })).not.toBeInTheDocument()
  })

  it('opens an empty form from New event', async () => {
    const user = await openPage()
    await user.click(screen.getByRole('button', { name: /new event/i }))
    expect(screen.getByRole('heading', { name: /new event/i })).toBeInTheDocument()
    expect(field(/^name$/i)).toHaveValue('')
  })

  it('creates the event, shows a success message and reloads the list', async () => {
    vi.mocked(createEvent).mockResolvedValue(makeEvent({ id: 3, name: 'Jazz Evening' }))
    const user = await openPage()
    vi.mocked(fetchEvents).mockResolvedValueOnce([ROCK, FOOD, makeEvent({ id: 3, name: 'Jazz Evening' })])

    await user.click(screen.getByRole('button', { name: /new event/i }))
    await user.type(field(/^code$/i), 'EVT-003')
    await user.type(field(/^name$/i), 'Jazz Evening')
    await user.type(field(/^venue$/i), 'Blue Hall')
    await user.type(field(/^category$/i), 'Music')
    fireEvent.change(field(/starts at/i), { target: { value: '2099-12-20T18:00' } })
    await user.type(field(/ticket price/i), '800')
    await user.type(field(/seats available/i), '40')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(createEvent).toHaveBeenCalledWith({
      code: 'EVT-003',
      name: 'Jazz Evening',
      venue: 'Blue Hall',
      category: 'Music',
      starts_at: new Date('2099-12-20T18:00').toISOString(),
      ticket_price: '800',
      seats_available: 40,
    })
    expect(await screen.findByRole('status')).toHaveTextContent(/event created/i)
    expect(await screen.findByRole('button', { name: 'Edit Jazz Evening' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /new event/i })).not.toBeInTheDocument()
    expect(fetchEvents).toHaveBeenCalledTimes(2)
  })

  it('keeps the form open and shows the backend error when creating fails', async () => {
    vi.mocked(createEvent).mockRejectedValue(new ApiError(400, 'Event code already exists'))
    const user = await openPage()

    await user.click(screen.getByRole('button', { name: /new event/i }))
    await user.type(field(/^code$/i), 'EVT-001')
    await user.type(field(/^name$/i), 'Dup')
    await user.type(field(/^venue$/i), 'Hall')
    await user.type(field(/^category$/i), 'Music')
    fireEvent.change(field(/starts at/i), { target: { value: '2099-12-20T18:00' } })
    await user.type(field(/ticket price/i), '800')
    await user.type(field(/seats available/i), '40')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Event code already exists')
    expect(screen.getByRole('heading', { name: /new event/i })).toBeInTheDocument()
  })

  it('closes the form with Cancel', async () => {
    const user = await openPage()
    await user.click(screen.getByRole('button', { name: /new event/i }))
    await user.click(screen.getByRole('button', { name: /^cancel$/i }))
    expect(screen.queryByRole('heading', { name: /new event/i })).not.toBeInTheDocument()
  })
})

describe('AdminPage update', () => {
  it('opens the form prefilled with the chosen event', async () => {
    const user = await openPage()
    await user.click(screen.getByRole('button', { name: 'Edit Food Fest' }))
    expect(screen.getByRole('heading', { name: /edit event/i })).toBeInTheDocument()
    expect(field(/^name$/i)).toHaveValue('Food Fest')
    expect(field(/^venue$/i)).toHaveValue('Town Hall')
  })

  it('updates the event, shows a success message and reloads the list', async () => {
    vi.mocked(updateEvent).mockResolvedValue(makeEvent({ name: 'Rock Night 2' }))
    const user = await openPage()
    vi.mocked(fetchEvents).mockResolvedValueOnce([makeEvent({ name: 'Rock Night 2' }), FOOD])

    await user.click(screen.getByRole('button', { name: 'Edit Rock Night' }))
    await user.clear(field(/^name$/i))
    await user.type(field(/^name$/i), 'Rock Night 2')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(updateEvent).toHaveBeenCalledTimes(1)
    expect(vi.mocked(updateEvent).mock.calls[0][0]).toBe(1)
    expect(vi.mocked(updateEvent).mock.calls[0][1]).toMatchObject({ name: 'Rock Night 2', code: 'EVT-001' })
    expect(await screen.findByRole('status')).toHaveTextContent(/event updated/i)
    expect(await screen.findByRole('button', { name: 'Edit Rock Night 2' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /edit event/i })).not.toBeInTheDocument()
    expect(fetchEvents).toHaveBeenCalledTimes(2)
  })

  it('keeps the form open and shows the backend error when updating fails', async () => {
    vi.mocked(updateEvent).mockRejectedValue(new ApiError(404, 'Event not found'))
    const user = await openPage()

    await user.click(screen.getByRole('button', { name: 'Edit Rock Night' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Event not found')
    expect(screen.getByRole('heading', { name: /edit event/i })).toBeInTheDocument()
  })
})