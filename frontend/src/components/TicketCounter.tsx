import type { ChangeEvent } from 'react'
import { clampTickets } from '../domain/rules'
import { MinusIcon, PlusIcon } from './Icons'

interface TicketCounterProps {
  value: number
  max: number
  onChange: (value: number) => void
  disabled?: boolean
}

const stepButton =
  'grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-[#0C0E13] text-zinc-200 transition hover:border-white/20 hover:bg-white/6 focus:outline-none focus:ring-2 focus:ring-violet-500/50 disabled:cursor-not-allowed disabled:opacity-40'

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
        <MinusIcon className="h-4 w-4" />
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
        className="h-10 w-16 rounded-xl border border-white/10 bg-[#0C0E13] text-center font-display text-sm font-bold tabular-nums text-white outline-none transition [appearance:textfield] focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25 disabled:opacity-60 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        aria-label="Increase tickets"
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
        className={stepButton}
      >
        <PlusIcon className="h-4 w-4" />
      </button>
    </div>
  )
}