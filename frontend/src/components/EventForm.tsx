import { useState, type ChangeEvent, type FormEvent } from 'react'
import { ApiError } from '../api/client'
import type { EventInput, EventItem } from '../api/types'
import {
  EMPTY_EVENT_FORM,
  toEventInput,
  toFormValues,
  validateEventForm,
  type EventFormErrors,
  type EventFormValues,
} from '../domain/eventForm'
import { TextField } from './TextField'

interface EventFormProps {
  /** Present when editing an existing event; absent when creating a new one. */
  initial?: EventItem
  onSubmit: (input: EventInput) => Promise<void>
  onCancel: () => void
}

export function EventForm({ initial, onSubmit, onCancel }: EventFormProps) {
  const [values, setValues] = useState<EventFormValues>(initial ? toFormValues(initial) : EMPTY_EVENT_FORM)
  const [errors, setErrors] = useState<EventFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const set = (key: keyof EventFormValues) => (event: ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({ ...current, [key]: event.target.value }))

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const nextErrors = validateEventForm(values)
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      await onSubmit(toEventInput(values))
    } catch (caught) {
      setFormError(caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Code" value={values.code} onChange={set('code')} error={errors.code} />
        <TextField label="Name" value={values.name} onChange={set('name')} error={errors.name} />
        <TextField label="Venue" value={values.venue} onChange={set('venue')} error={errors.venue} />
        <TextField label="Category" value={values.category} onChange={set('category')} error={errors.category} />
        <TextField
          label="Starts at"
          type="datetime-local"
          className="   col-span-full"
          value={values.startsAt}
          onChange={set('startsAt')}
          error={errors.startsAt}
        />
        <TextField
          label="Ticket price"
          inputMode="decimal"
          value={values.ticketPrice}
          onChange={set('ticketPrice')}
          error={errors.ticketPrice}
        />
        <TextField
          label="Seats available"
          inputMode="numeric"
          value={values.seatsAvailable}
          onChange={set('seatsAvailable')}
          error={errors.seatsAvailable}
        />
      </div>

      {formError && (
        <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {formError}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/60 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Saving…' : initial ? 'Save changes' : 'Create event'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400/60 disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}