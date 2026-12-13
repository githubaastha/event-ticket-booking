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
      className="space-y-6 rounded-2xl border border-white/10 bg-[#111318] p-5 shadow-xl shadow-black/25 ring-1 ring-inset ring-white/4 sm:p-6"
    >
      <div className="space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Event identity
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Code"
            placeholder="e.g. EVT-101"
            value={values.code}
            onChange={set('code')}
            error={errors.code}
          />
          <TextField
            label="Name"
            placeholder="e.g. Summer Indie Fest"
            value={values.name}
            onChange={set('name')}
            error={errors.name}
          />
          <TextField
            label="Venue"
            placeholder="e.g. Phoenix Arena"
            value={values.venue}
            onChange={set('venue')}
            error={errors.venue}
          />
          <TextField
            label="Category"
            placeholder="e.g. Music"
            value={values.category}
            onChange={set('category')}
            error={errors.category}
          />
        </div>
      </div>

      <div className="space-y-4 border-t border-white/8 pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Schedule, pricing &amp; capacity
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Starts at"
            type="datetime-local"
            wrapperClassName="sm:col-span-2"
            value={values.startsAt}
            onChange={set('startsAt')}
            error={errors.startsAt}
          />
          <TextField
            label="Ticket price"
            inputMode="decimal"
            placeholder="e.g. 999.00"
            value={values.ticketPrice}
            onChange={set('ticketPrice')}
            error={errors.ticketPrice}
          />
          <TextField
            label="Seats available"
            inputMode="numeric"
            placeholder="e.g. 150"
            value={values.seatsAvailable}
            onChange={set('seatsAvailable')}
            error={errors.seatsAvailable}
          />
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300"
        >
          {formError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/8 pt-5">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-xl border border-white/10 bg-white/3 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/8 focus:outline-none focus:ring-2 focus:ring-violet-500/50 disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Saving…' : initial ? 'Save changes' : 'Create event'}
        </button>
      </div>
    </form>
  )
}