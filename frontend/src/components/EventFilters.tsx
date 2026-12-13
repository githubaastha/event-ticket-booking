import { useState, type ChangeEvent, type FormEvent } from 'react'
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  validateFilters,
  type EventFilters as Filters,
  type FilterErrors,
} from '../domain/filters'
import { MapPinIcon, SearchIcon, SparklesIcon, XIcon } from './Icons'
import { TextField } from './TextField'

interface EventFiltersProps {
  onSearch: (filters: Filters) => void
  onReset: () => void
  disabled?: boolean
}

const FILTER_LABELS: { key: keyof Filters; label: string }[] = [
  { key: 'name', label: 'Name' },
  { key: 'venue', label: 'Venue' },
  { key: 'category', label: 'Category' },
  { key: 'dateFrom', label: 'From' },
  { key: 'dateTo', label: 'To' },
  { key: 'minPrice', label: 'Min ₹' },
  { key: 'maxPrice', label: 'Max ₹' },
]

/** Compact search and filter bar for the events dashboard. */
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

  function removeFilter(key: keyof Filters) {
    const next = { ...values, [key]: '' }
    setValues(next)
    const nextErrors = validateFilters(next)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length === 0) {
      if (hasActiveFilters(next)) {
        onSearch(next)
      } else {
        onReset()
      }
    }
  }

  const activeChips = FILTER_LABELS.filter(({ key }) => values[key].trim() !== '')

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Filter events"
      className="space-y-3 rounded-2xl border border-white/10 bg-[#111318] p-4 shadow-lg shadow-black/25 ring-1 ring-inset ring-white/4"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
        <TextField
          label="Name"
          wrapperClassName="lg:col-span-4"
          leadingIcon={<SearchIcon className="h-4 w-4" />}
          value={values.name}
          onChange={set('name')}
          placeholder="Search events…"
        />
        <TextField
          label="Venue"
          wrapperClassName="lg:col-span-3"
          leadingIcon={<MapPinIcon className="h-4 w-4" />}
          value={values.venue}
          onChange={set('venue')}
          placeholder="Any venue"
        />
        <TextField
          label="Category"
          wrapperClassName="lg:col-span-2"
          leadingIcon={<SparklesIcon className="h-4 w-4" />}
          value={values.category}
          onChange={set('category')}
          placeholder="Any category"
        />
        <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3 lg:justify-end">
          <button
            type="button"
            onClick={handleReset}
            className="flex-1 rounded-xl border border-white/10 bg-white/3 px-3.5 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-white/20 hover:bg-white/8 focus:outline-none focus:ring-2 focus:ring-violet-500/50 lg:flex-none"
          >
            Clear filters
          </button>
          <button
            type="submit"
            disabled={disabled}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 disabled:cursor-not-allowed disabled:opacity-60 lg:flex-none"
          >
            <SearchIcon className="h-4 w-4" />
            <span>Search</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-white/6 bg-[#0C0E13] p-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <TextField
            label="From date"
            type="date"
            value={values.dateFrom}
            onChange={set('dateFrom')}
            error={errors.dateFrom}
          />
          <TextField
            label="To date"
            type="date"
            value={values.dateTo}
            onChange={set('dateTo')}
            error={errors.dateTo}
          />
          <TextField
            label="Min price"
            inputMode="decimal"
            value={values.minPrice}
            onChange={set('minPrice')}
            placeholder="0"
            error={errors.minPrice}
          />
          <TextField
            label="Max price"
            inputMode="decimal"
            value={values.maxPrice}
            onChange={set('maxPrice')}
            placeholder="5000"
            error={errors.maxPrice}
          />
        </div>
        <p className="mt-2 text-right text-[11px] text-zinc-500">Dates are matched in UTC</p>
      </div>

      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-medium text-zinc-400">Active:</span>
          {activeChips.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => removeFilter(key)}
              aria-label={`Remove ${label} filter`}
              className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-violet-200 transition hover:bg-violet-500/25"
            >
              <span>
                {label}: {values[key]}
              </span>
              <XIcon className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}
    </form>
  )
}