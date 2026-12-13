export interface EventFilters {
  name: string
  venue: string
  category: string
  dateFrom: string // YYYY-MM-DD
  dateTo: string // YYYY-MM-DD
  minPrice: string
  maxPrice: string
}

export const EMPTY_FILTERS: EventFilters = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
}

export type FilterErrors = Partial<Record<'minPrice' | 'maxPrice' | 'dateFrom' | 'dateTo', string>>

const PRICE_PATTERN = /^\d+(\.\d+)?$/
const INVALID_PRICE = 'Enter a valid price.'

/** Maps the form values to the backend's query parameters, leaving out blank ones. */
export function toSearchQuery(filters: EventFilters): Record<string, string> {
  const entries: [string, string][] = [
    ['name', filters.name],
    ['venue', filters.venue],
    ['category', filters.category],
    ['date_from', filters.dateFrom],
    ['date_to', filters.dateTo],
    ['min_price', filters.minPrice],
    ['max_price', filters.maxPrice],
  ]
  const query: Record<string, string> = {}
  for (const [key, value] of entries) {
    const trimmed = value.trim()
    if (trimmed) query[key] = trimmed
  }
  return query
}

export const hasActiveFilters = (filters: EventFilters): boolean =>
  Object.values(filters).some((value) => value.trim() !== '')

/** Catches the ranges the backend would reject with a 422, so the user sees the message inline. */
export function validateFilters(filters: EventFilters): FilterErrors {
  const errors: FilterErrors = {}
  const min = filters.minPrice.trim()
  const max = filters.maxPrice.trim()
  const minOk = min === '' || PRICE_PATTERN.test(min)
  const maxOk = max === '' || PRICE_PATTERN.test(max)

  if (!minOk) errors.minPrice = INVALID_PRICE
  if (!maxOk) errors.maxPrice = INVALID_PRICE
  if (min && max && minOk && maxOk && Number(max) < Number(min)) {
    errors.maxPrice = 'Maximum price must be at least the minimum.'
  }

  const from = filters.dateFrom.trim()
  const to = filters.dateTo.trim()
  // ISO dates (YYYY-MM-DD) sort correctly as plain strings.
  if (from && to && to < from) {
    errors.dateTo = 'End date must be on or after the start date.'
  }
  return errors
}