import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { deleteEvent } from '../api/adminEvents'
import { ApiError } from '../api/client'
import type { EventItem } from '../api/types'

interface DeleteEventDialogProps {
  event: EventItem
  onClose: () => void
  /** Called once after a successful deletion, so the page can refresh its list. */
  onDeleted: () => void
}

export function DeleteEventDialog({ event, onClose, onDeleted }: DeleteEventDialogProps) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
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
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])')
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

  async function confirm() {
    if (submitting) return
    setError(null)
    setSubmitting(true)
    try {
      await deleteEvent(event.id)
      setDone(true)
      onDeleted()
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
      onClick={(clickEvent) => {
        if (clickEvent.target === clickEvent.currentTarget && !submitting) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-event-title"
        aria-describedby="delete-event-description"
        tabIndex={-1}
        onKeyDown={trapTab}
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl outline-none"
      >
        <h2 id="delete-event-title" className="text-xl font-bold text-white">
          Delete this event?
        </h2>
        <p id="delete-event-description" className="mt-2 text-sm text-slate-300">
          {`${event.name} will be permanently deleted. This cannot be undone.`}
        </p>

        {done ? (
          <div className="mt-6 space-y-4">
            <p
              role="status"
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300"
            >
              {`${event.name} was deleted.`}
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
          <div className="mt-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300"
              >
                {error}
              </div>
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="flex-1 rounded-lg border border-slate-700 px-4 py-2.5 font-medium text-slate-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400/60 disabled:opacity-60"
              >
                Keep event
              </button>
              <button
                type="button"
                onClick={() => void confirm()}
                disabled={submitting}
                className="flex-1 rounded-lg bg-red-500 px-4 py-2.5 font-semibold text-white hover:bg-red-400 focus:outline-none focus:ring-2 focus:ring-red-400/60 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Deleting…' : 'Yes, delete event'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}