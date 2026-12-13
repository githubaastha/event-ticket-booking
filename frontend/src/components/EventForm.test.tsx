import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '../api/client'
import type { EventInput, EventItem } from '../api/types'
import { EventForm } from './EventForm'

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

interface RenderProps {
  initial?: EventItem
  onSubmit?: (input: EventInput) => Promise<void>
}

function renderForm({ initial, onSubmit }: RenderProps = {}) {
  const submit = onSubmit ?? vi.fn().mockResolvedValue(undefined)
  const onCancel = vi.fn()
  render(<EventForm initial={initial} onSubmit={submit} onCancel={onCancel} />)
  return { onSubmit: submit, onCancel, user: userEvent.setup() }
}

const field = (label: RegExp) => screen.getByLabelText(label) as HTMLInputElement

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(field(/^code$/i), 'EVT-100')
  await user.type(field(/^name$/i), 'Jazz Evening')
  await user.type(field(/^venue$/i), 'Blue Hall')
  await user.type(field(/^category$/i), 'Music')
  fireEvent.change(field(/starts at/i), { target: { value: '2099-12-20T18:00' } })
  await user.type(field(/ticket price/i), '1500')
  await user.type(field(/seats available/i), '50')
}

describe('EventForm in create mode', () => {
  it('renders empty fields and a Create event button', () => {
    renderForm()
    for (const label of [
      /^code$/i,
      /^name$/i,
      /^venue$/i,
      /^category$/i,
      /starts at/i,
      /ticket price/i,
      /seats available/i,
    ]) {
      expect(field(label)).toHaveValue('')
    }
    expect(screen.getByRole('button', { name: 'Create event' })).toBeEnabled()
  })

  it('shows required errors and does not submit an empty form', async () => {
    const { onSubmit, user } = renderForm()
    await user.click(screen.getByRole('button', { name: 'Create event' }))
    expect(screen.getAllByText(/is required/i).length).toBeGreaterThanOrEqual(7)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows an error and does not submit when the price is not a number', async () => {
    const { onSubmit, user } = renderForm()
    await fillValid(user)
    await user.clear(field(/ticket price/i))
    await user.type(field(/ticket price/i), 'abc')
    await user.click(screen.getByRole('button', { name: 'Create event' }))
    expect(screen.getByText(/enter a valid price/i)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows an error and does not submit when the seats are not a whole number', async () => {
    const { onSubmit, user } = renderForm()
    await fillValid(user)
    await user.clear(field(/seats available/i))
    await user.type(field(/seats available/i), '1.5')
    await user.click(screen.getByRole('button', { name: 'Create event' }))
    expect(screen.getByText(/whole number/i)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits the event built from the form values', async () => {
    const { onSubmit, user } = renderForm()
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: 'Create event' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith({
      code: 'EVT-100',
      name: 'Jazz Evening',
      venue: 'Blue Hall',
      category: 'Music',
      starts_at: new Date('2099-12-20T18:00').toISOString(),
      ticket_price: '1500',
      seats_available: 50,
    })
  })
})

describe('EventForm in edit mode', () => {
  it('is prefilled with the event and offers Save changes', () => {
    renderForm({ initial: EVENT })
    expect(field(/^code$/i)).toHaveValue('EVT-001')
    expect(field(/^name$/i)).toHaveValue('Rock Night')
    expect(field(/^venue$/i)).toHaveValue('City Arena')
    expect(field(/^category$/i)).toHaveValue('Music')
    expect(field(/ticket price/i)).toHaveValue('1500.00')
    expect(field(/seats available/i)).toHaveValue('50')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
  })

  it('submits the changed values and keeps the start time as the same moment', async () => {
    const { onSubmit, user } = renderForm({ initial: EVENT })
    await user.clear(field(/^name$/i))
    await user.type(field(/^name$/i), 'Rock Night 2')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(onSubmit).toHaveBeenCalledWith({
      code: 'EVT-001',
      name: 'Rock Night 2',
      venue: 'City Arena',
      category: 'Music',
      starts_at: new Date(EVENT.starts_at).toISOString(),
      ticket_price: '1500.00',
      seats_available: 50,
    })
  })
})

describe('EventForm states', () => {
  it('shows progress and locks the button while saving', async () => {
    const { user } = renderForm({
      initial: EVENT,
      onSubmit: vi.fn(() => new Promise<void>(() => {})),
    })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(screen.getByRole('button', { name: /^saving/i })).toBeDisabled()
  })

  it('shows the backend error and lets the admin try again', async () => {
    const { user } = renderForm({
      initial: EVENT,
      onSubmit: vi.fn().mockRejectedValue(new ApiError(400, 'Event code already exists')),
    })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Event code already exists')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
  })

  it('shows a generic message for an unexpected error', async () => {
    const { user } = renderForm({
      initial: EVENT,
      onSubmit: vi.fn().mockRejectedValue(new Error('boom')),
    })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i)
  })

  it('shows no error after a successful save', async () => {
    const { user } = renderForm({ initial: EVENT })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('calls onCancel from the Cancel button', async () => {
    const { user, onCancel } = renderForm()
    await user.click(screen.getByRole('button', { name: /^cancel$/i }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})