import type { EventInput, EventItem } from '../api/types'

/** Every field as the text the admin typed. Conversion to the API shape happens in toEventInput. */
export interface EventFormValues {
  code: string
  name: string
  venue: string
  category: string
  startsAt: string // value of a datetime-local input: YYYY-MM-DDTHH:mm, in the admin's local time
  ticketPrice: string
  seatsAvailable: string
}

export type EventFormErrors = Partial<Record<keyof EventFormValues, string>>

export const EMPTY_EVENT_FORM: EventFormValues = {
  code: '',
  name: '',
  venue: '',
  category: '',
  startsAt: '',
  ticketPrice: '',
  seatsAvailable: '',
}

const PRICE_PATTERN = /^\d+(\.\d+)?$/
const WHOLE_NUMBER_PATTERN = /^\d+$/

const REQUIRED_LABELS: Record<keyof EventFormValues, string> = {
  code: 'Code',
  name: 'Name',
  venue: 'Venue',
  category: 'Category',
  startsAt: 'Start date and time',
  ticketPrice: 'Ticket price',
  seatsAvailable: 'Seats available',
}

/** Checks only that each field is filled in and has the right kind of value. The backend owns every other rule. */
export function validateEventForm(values: EventFormValues): EventFormErrors {
  const errors: EventFormErrors = {}

  for (const key of Object.keys(REQUIRED_LABELS) as (keyof EventFormValues)[]) {
    if (values[key].trim() === '') errors[key] = `${REQUIRED_LABELS[key]} is required.`
  }

  if (!errors.startsAt && Number.isNaN(new Date(values.startsAt).getTime())) {
    errors.startsAt = 'Enter a valid date and time.'
  }
  if (!errors.ticketPrice && !PRICE_PATTERN.test(values.ticketPrice.trim())) {
    errors.ticketPrice = 'Enter a valid price.'
  }
  if (!errors.seatsAvailable && !WHOLE_NUMBER_PATTERN.test(values.seatsAvailable.trim())) {
    errors.seatsAvailable = 'Seats must be a whole number.'
  }
  return errors
}

/** Builds the request body. The start becomes the exact moment as a UTC ISO string; the price is sent as typed. */
export function toEventInput(values: EventFormValues): EventInput {
  return {
    code: values.code.trim(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category.trim(),
    starts_at: new Date(values.startsAt).toISOString(),
    ticket_price: values.ticketPrice.trim(),
    seats_available: Number(values.seatsAvailable.trim()),
  }
}

const pad = (value: number) => String(value).padStart(2, '0')

/** Fills the form from an existing event, showing its start in the admin's local time. */
export function toFormValues(event: EventItem): EventFormValues {
  const start = new Date(event.starts_at)
  const startsAt = Number.isNaN(start.getTime())
    ? ''
    : `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}T${pad(start.getHours())}:${pad(start.getMinutes())}`
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt,
    ticketPrice: event.ticket_price,
    seatsAvailable: String(event.seats_available),
  }
}