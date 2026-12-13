import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { addSeats } from '../api/adminEvents'
import { ApiError } from '../api/client'
import type { EventItem } from '../api/types'
import { TextField } from './TextField'

interface AddSeatsDialogProps {
  event: EventItem
  onClose: () => void
  /** Called once after seats are added, so the page can refresh its list. */
  onAdded: () => void
}

const WHOLE_NUMBER_PATTERN = /^\d+$/

export function AddSeatsDialog({ event, onClose, onAdded }: AddSeatsDialogProps) {
  const [seatsText, setSeatsText] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [addedCount, setAddedCount] = useState<number | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  // Move focus into the dialog on open, and give it back to the previous element on close.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    dialogRef.current?.focus()
    return () => {
      if (previous && document.contains(previous)) previous.focus()
    }
  }, [])

  // Escape closes the dialog, except while the request is in flight.
  useEffect(() => {
    if (submitting) return
    const onKeyDown = (keyEvent: globalThis.KeyboardEvent) => {
      if (keyEvent.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [submitting, onClose])

  // Keep Tab inside the dialog.
  function trapTab(keyEvent: KeyboardEvent<HTMLDivElement>) {
    if (keyEvent.key !== 'Tab') return
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'input:not([disabled]), button:not([disabled])',
    )
    if (!focusable || focusable.length === 0) {
      keyEvent.preventDefault()
      return
    }
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement
    if (keyEvent.shiftKey && (active === first || active === dialogRef.current)) {
      keyEvent.preventDefault()
      last.focus()
    } else if (!keyEvent.shiftKey && active === last) {
      keyEvent.preventDefault()
      first.focus()
    }
  }

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (submitting) return

    const trimmed = seatsText.trim()
    if (trimmed === '') {
      setFieldError('Seats to add is required.')
      return
    }
    if (!WHOLE_NUMBER_PATTERN.test(trimmed)) {
      setFieldError('Seats must be a whole number.')
      return
    }
    const count = Number(trimmed)
    if (count < 1) {
      setFieldError('Enter at least 1 seat.')
      return
    }

    setFieldError(null)
    setApiError(null)
    setSubmitting(true)
    try {
      await addSeats(event.id, count)
      setAddedCount(count)
      onAdded()
    } catch (caught) {
      setApiError(caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const currentSeatsText = `${event.seats_available} ${event.seats_available === 1 ? 'seat' : 'seats'}`

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
      onClick={(clickEvent) => {
        if (clickEvent.target === clickEvent.currentTarget && !submitting) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-seats-title"
        tabIndex={-1}
        onKeyDown={trapTab}
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl outline-none"
      >
        <h2 id="add-seats-title" className="text-xl font-bold text-white">
          Add seats
        </h2>
        <p className="mt-1 text-sm text-slate-300">
          {`${event.name} · ${currentSeatsText} available`}
        </p>

        {addedCount !== null ? (
          <div className="mt-6 space-y-4">
            <p
              role="status"
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300"
            >
              {`Added ${addedCount} ${addedCount === 1 ? 'seat' : 'seats'} to ${event.name}.`}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-lg bg-indigo-500 px-4 py-2.5 font-semibold text-white hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/60"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-6 space-y-4">
            <TextField
              label="Seats to add"
              type="text"
              inputMode="numeric"
              value={seatsText}
              onChange={(e) => {
                setSeatsText(e.target.value)
                if (fieldError) setFieldError(null)
              }}
              error={fieldError}
              disabled={submitting}
              placeholder="e.g. 25"
            />

            {apiError && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300"
              >
                {apiError}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="flex-1 rounded-lg border border-slate-700 px-4 py-2.5 font-medium text-slate-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400/60 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-lg bg-indigo-500 px-4 py-2.5 font-semibold text-white hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/60 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Adding…' : 'Add seats'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}