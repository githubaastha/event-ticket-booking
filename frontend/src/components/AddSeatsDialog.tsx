import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { addSeats } from '../api/adminEvents'
import { ApiError } from '../api/client'
import type { EventItem } from '../api/types'
import { CheckIcon, UsersIcon, XIcon } from './Icons'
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
      className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm"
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
        className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#111318] p-6 shadow-2xl shadow-black/60 outline-none ring-1 ring-inset ring-white/6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-500/15 text-violet-400 ring-1 ring-inset ring-violet-500/25">
              <UsersIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 id="add-seats-title" className="font-display text-lg font-bold text-white">
                Add seats
              </h2>
              <p className="text-xs text-zinc-400">
                {`${event.name} · ${currentSeatsText} available`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/6 hover:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-violet-500/50 disabled:opacity-40"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        {addedCount !== null ? (
          <div className="mt-6 space-y-4">
            <div
              role="status"
              className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200"
            >
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/20 text-emerald-400">
                <CheckIcon className="h-3 w-3" />
              </span>
              <span>{`Added ${addedCount} ${addedCount === 1 ? 'seat' : 'seats'} to ${event.name}.`}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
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
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300"
              >
                {apiError}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="flex-1 rounded-xl border border-white/10 bg-white/3 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/8  focus:outline-none focus:ring-2 focus:ring-violet-500/50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 disabled:cursor-not-allowed disabled:opacity-60"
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