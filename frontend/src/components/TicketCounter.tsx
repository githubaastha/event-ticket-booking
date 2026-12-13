import type { ChangeEvent } from 'react'
import { clampTickets } from '../domain/rules'

interface TicketCounterProps {
  value: number
  max: number
  onChange: (value: number) => void
  disabled?: boolean
}

const stepButton =
  'grid h-10 w-10 place-items-center rounded-lg border border-slate-700 text-lg font-semibold text-slate-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400/60 disabled:cursor-not-allowed disabled:opacity-40'

/** Ticket count control. Always between 1 and the seats available. */
export function TicketCounter({ value, max, onChange, disabled = false }: TicketCounterProps) {
  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    onChange(clampTickets(Number(event.target.value), max))
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label="Decrease tickets"
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
        className={stepButton}
      >
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        aria-label="Number of tickets"
        min={1}
        max={max}
        step={1}
        value={value}
        disabled={disabled}
        onChange={handleInput}
        className="h-10 w-16 rounded-lg border border-slate-700 bg-slate-900 text-center text-slate-100 outline-none [appearance:textfield] focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/40 disabled:opacity-60 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        aria-label="Increase tickets"
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
        className={stepButton}
      >
        +
      </button>
    </div>
  )
}