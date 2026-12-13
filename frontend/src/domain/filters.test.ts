import {
  EMPTY_FILTERS,
  hasActiveFilters,
  toSearchQuery,
  validateFilters,
  type EventFilters,
} from './filters'

const withFilters = (overrides: Partial<EventFilters>): EventFilters => ({
  ...EMPTY_FILTERS,
  ...overrides,
})

describe('toSearchQuery', () => {
  it('returns an empty object when no filter is set', () => {
    expect(toSearchQuery(EMPTY_FILTERS)).toEqual({})
  })

  it('maps the filters to the backend parameter names', () => {
    const query = toSearchQuery({
      name: 'rock',
      venue: 'arena',
      category: 'Music',
      dateFrom: '2026-12-20',
      dateTo: '2026-12-31',
      minPrice: '100',
      maxPrice: '2500.50',
    })
    expect(query).toEqual({
      name: 'rock',
      venue: 'arena',
      category: 'Music',
      date_from: '2026-12-20',
      date_to: '2026-12-31',
      min_price: '100',
      max_price: '2500.50',
    })
  })

  it('trims values and leaves out blank ones', () => {
    const query = toSearchQuery(withFilters({ name: '  rock  ', venue: '   ', category: '' }))
    expect(query).toEqual({ name: 'rock' })
  })
})

describe('hasActiveFilters', () => {
  it('is false when every field is empty or only spaces', () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false)
    expect(hasActiveFilters(withFilters({ name: '   ' }))).toBe(false)
  })

  it('is true as soon as one field has a value', () => {
    expect(hasActiveFilters(withFilters({ category: 'Music' }))).toBe(true)
    expect(hasActiveFilters(withFilters({ maxPrice: '0' }))).toBe(true)
    expect(hasActiveFilters(withFilters({ dateFrom: '2026-12-20' }))).toBe(true)
  })
})

describe('validateFilters', () => {
  it('has no errors for empty filters', () => {
    expect(validateFilters(EMPTY_FILTERS)).toEqual({})
  })

  it('has no errors for a valid range of prices and dates', () => {
    const errors = validateFilters(
      withFilters({
        minPrice: '100',
        maxPrice: '2500.50',
        dateFrom: '2026-12-20',
        dateTo: '2026-12-31',
      }),
    )
    expect(errors).toEqual({})
  })

  it('accepts equal prices and equal dates', () => {
    const errors = validateFilters(
      withFilters({
        minPrice: '500',
        maxPrice: '500',
        dateFrom: '2026-12-20',
        dateTo: '2026-12-20',
      }),
    )
    expect(errors).toEqual({})
  })

  it('rejects a minimum price that is not a number', () => {
    expect(validateFilters(withFilters({ minPrice: 'abc' })).minPrice).toMatch(/valid price/i)
  })

  it('rejects a negative price', () => {
    expect(validateFilters(withFilters({ maxPrice: '-5' })).maxPrice).toMatch(/valid price/i)
  })

  it('rejects a maximum price below the minimum', () => {
    const errors = validateFilters(withFilters({ minPrice: '500', maxPrice: '100' }))
    expect(errors.maxPrice).toMatch(/at least the minimum/i)
    expect(errors.minPrice).toBeUndefined()
  })

  it('does not compare prices when one of them is not a number', () => {
    const errors = validateFilters(withFilters({ minPrice: '500', maxPrice: 'abc' }))
    expect(errors.maxPrice).toMatch(/valid price/i)
  })

  it('rejects an end date before the start date', () => {
    const errors = validateFilters(withFilters({ dateFrom: '2026-12-31', dateTo: '2026-12-20' }))
    expect(errors.dateTo).toMatch(/on or after/i)
  })

  it('allows a single date bound on its own', () => {
    expect(validateFilters(withFilters({ dateFrom: '2026-12-31' }))).toEqual({})
    expect(validateFilters(withFilters({ dateTo: '2026-12-20' }))).toEqual({})
  })
})