import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { EventItem } from '../api/types'
import { EventCard } from './EventCard'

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

function renderCard(event: EventItem) {
  const onBook = vi.fn()
  render(
    <ul>
      <EventCard event={event} onBook={onBook} />
    </ul>,
  )
  return onBook
}

const bookButton = () => screen.getByRole('button', { name: 'Book tickets for Rock Night' })

describe('EventCard Book button', () => {
  it('is enabled for an upcoming event with seats', () => {
    renderCard(makeEvent())
    expect(bookButton()).toBeEnabled()
  })

  it('is enabled when exactly one seat is left', () => {
    renderCard(makeEvent({ seats_available: 1 }))
    expect(bookButton()).toBeEnabled()
  })

  it('calls onBook with the event when clicked', async () => {
    const event = makeEvent()
    const onBook = renderCard(event)
    await userEvent.click(bookButton())
    expect(onBook).toHaveBeenCalledTimes(1)
    expect(onBook).toHaveBeenCalledWith(event)
  })

  it('is disabled when the event is sold out', async () => {
    const onBook = renderCard(makeEvent({ seats_available: 0 }))
    expect(bookButton()).toBeDisabled()
    await userEvent.click(bookButton())
    expect(onBook).not.toHaveBeenCalled()
  })

  it('is disabled when the event has started', async () => {
    const onBook = renderCard(makeEvent({ starts_at: PAST }))
    expect(bookButton()).toBeDisabled()
    await userEvent.click(bookButton())
    expect(onBook).not.toHaveBeenCalled()
  })

  it('is disabled when the event has started and is sold out', () => {
    renderCard(makeEvent({ starts_at: PAST, seats_available: 0 }))
    expect(bookButton()).toBeDisabled()
  })
})