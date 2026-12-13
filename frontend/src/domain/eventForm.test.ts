import {
  EMPTY_EVENT_FORM,
  toEventInput,
  toFormValues,
  validateEventForm,
  type EventFormValues,
} from './eventForm'

const VALID: EventFormValues = {
  code: 'EVT-001',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'Music',
  startsAt: '2099-12-20T18:00',
  ticketPrice: '1500',
  seatsAvailable: '50',
}

const withValues = (overrides: Partial<EventFormValues>): EventFormValues => ({
  ...VALID,
  ...overrides,
})

describe('validateEventForm', () => {
  it('has no errors for valid values', () => {
    expect(validateEventForm(VALID)).toEqual({})
  })

  it('requires every field when the form is empty', () => {
    const errors = validateEventForm(EMPTY_EVENT_FORM)
    expect(Object.keys(errors).sort()).toEqual(
      ['category', 'code', 'name', 'seatsAvailable', 'startsAt', 'ticketPrice', 'venue'].sort(),
    )
    expect(errors.name).toMatch(/is required/i)
  })

  it('treats spaces-only text as empty', () => {
    expect(validateEventForm(withValues({ name: '   ' })).name).toMatch(/is required/i)
  })

  it('accepts decimal prices with or without decimals', () => {
    for (const ticketPrice of ['0', '1500', '12.5', '199.99']) {
      expect(validateEventForm(withValues({ ticketPrice }))).toEqual({})
    }
  })

  it('rejects a price that is not a plain decimal number', () => {
    for (const ticketPrice of ['abc', '1,500', '12.5.1']) {
      expect(validateEventForm(withValues({ ticketPrice })).ticketPrice).toMatch(/valid price/i)
    }
  })

  it('accepts a whole number of seats', () => {
    expect(validateEventForm(withValues({ seatsAvailable: '0' }))).toEqual({})
    expect(validateEventForm(withValues({ seatsAvailable: '250' }))).toEqual({})
  })

  it('rejects seats that are not a whole number', () => {
    for (const seatsAvailable of ['abc', '1.5']) {
      expect(validateEventForm(withValues({ seatsAvailable })).seatsAvailable).toMatch(/whole number/i)
    }
  })
})

describe('toEventInput', () => {
  it('builds the request body, trimming text and sending the price as typed', () => {
    expect(toEventInput(withValues({ name: '  Rock Night  ', code: ' EVT-001 ', ticketPrice: ' 1500 ' }))).toEqual({
      code: 'EVT-001',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'Music',
      starts_at: new Date('2099-12-20T18:00').toISOString(),
      ticket_price: '1500',
      seats_available: 50,
    })
  })
})

describe('toFormValues', () => {
  const EVENT = {
    id: 1,
    code: 'EVT-001',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'Music',
    starts_at: '2099-12-20T23:30:00+05:30',
    ticket_price: '1500.00',
    seats_available: 50,
  }

  it('copies the text fields, price and seats as strings', () => {
    expect(toFormValues(EVENT)).toMatchObject({
      code: 'EVT-001',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'Music',
      ticketPrice: '1500.00',
      seatsAvailable: '50',
    })
  })

  it('formats the start as a date-time input value', () => {
    expect(toFormValues(EVENT).startsAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })

  it('keeps the start time as the same moment after a round trip', () => {
    const roundTrip = toEventInput(toFormValues(EVENT)).starts_at
    expect(new Date(roundTrip).getTime()).toBe(new Date(EVENT.starts_at).getTime())
  })
})