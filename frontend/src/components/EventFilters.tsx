import { useState, type ChangeEvent, type FormEvent } from 'react'
import {
  EMPTY_FILTERS,
  validateFilters,
  type EventFilters as Filters,
  type FilterErrors,
} from '../domain/filters'
import { TextField } from './TextField'

interface EventFiltersProps {
  onSearch: (filters: Filters) => void
  onReset: () => void
  disabled?: boolean
}

/** Search form for the events dashboard. Validates before it asks the page to search. */
export function EventFilters({ onSearch, onReset, disabled = false }: EventFiltersProps) {
  const [values, setValues] = useState<Filters>(EMPTY_FILTERS)
  const [errors, setErrors] = useState<FilterErrors>({})

  const set = (key: keyof Filters) => (event: ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({ ...current, [key]: event.target.value }))

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validateFilters(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    onSearch(values)
  }

  function handleReset() {
    setValues(EMPTY_FILTERS)
    setErrors({})
    onReset()
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Filter events"
      className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TextField label="Name" value={values.name} onChange={set('name')} placeholder="e.g. Rock" />
        <TextField label="Venue" value={values.venue} onChange={set('venue')} placeholder="e.g. Arena" />
        <TextField label="Category" value={values.category} onChange={set('category')} placeholder="e.g. Music" />
        <div className="hidden lg:block" aria-hidden="true" />
        <TextField label="From date" type="date" value={values.dateFrom} onChange={set('dateFrom')} error={errors.dateFrom} />
        <TextField label="To date" type="date" value={values.dateTo} onChange={set('dateTo')} error={errors.dateTo} />
        <TextField label="Min price" inputMode="decimal" value={values.minPrice} onChange={set('minPrice')} placeholder="0" error={errors.minPrice} />
        <TextField label="Max price" inputMode="decimal" value={values.maxPrice} onChange={set('maxPrice')} placeholder="5000" error={errors.maxPrice} />
      </div>

      <p className="mt-3 text-xs text-slate-500">Dates are matched in UTC.</p>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={disabled}
          className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/60 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Search
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400/60"
        >
          Clear filters
        </button>
      </div>
    </form>
  )
}