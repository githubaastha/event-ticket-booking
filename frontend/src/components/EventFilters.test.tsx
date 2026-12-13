import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_FILTERS } from '../domain/filters'
import { EventFilters } from './EventFilters'

function renderFilters(props: { disabled?: boolean } = {}) {
  const onSearch = vi.fn()
  const onReset = vi.fn()
  render(<EventFilters onSearch={onSearch} onReset={onReset} {...props} />)
  return { onSearch, onReset }
}

const field = (label: RegExp) => screen.getByLabelText(label) as HTMLInputElement
const searchButton = () => screen.getByRole('button', { name: 'Search' })

describe('EventFilters', () => {
  it('renders every filter and the two buttons', () => {
    renderFilters()
    for (const label of [
      /^name$/i,
      /^venue$/i,
      /^category$/i,
      /from date/i,
      /to date/i,
      /min price/i,
      /max price/i,
    ]) {
      expect(field(label)).toBeInTheDocument()
    }
    expect(searchButton()).toBeEnabled()
    expect(screen.getByRole('button', { name: /clear filters/i })).toBeInTheDocument()
  })

  it('searches with the values the user entered', async () => {
    const { onSearch } = renderFilters()
    const user = userEvent.setup()
    await user.type(field(/^name$/i), 'rock')
    await user.type(field(/^category$/i), 'Music')
    await user.type(field(/min price/i), '100')
    fireEvent.change(field(/from date/i), { target: { value: '2026-12-20' } })
    await user.click(searchButton())

    expect(onSearch).toHaveBeenCalledTimes(1)
    expect(onSearch).toHaveBeenCalledWith({
      ...EMPTY_FILTERS,
      name: 'rock',
      category: 'Music',
      minPrice: '100',
      dateFrom: '2026-12-20',
    })
  })

  it('searches with empty filters when nothing is entered', async () => {
    const { onSearch } = renderFilters()
    await userEvent.click(searchButton())
    expect(onSearch).toHaveBeenCalledWith(EMPTY_FILTERS)
  })

  it('shows an error and does not search when a price is not a number', async () => {
    const { onSearch } = renderFilters()
    const user = userEvent.setup()
    await user.type(field(/min price/i), 'abc')
    await user.click(searchButton())
    expect(screen.getByText(/enter a valid price/i)).toBeInTheDocument()
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('shows an error and does not search when the maximum price is below the minimum', async () => {
    const { onSearch } = renderFilters()
    const user = userEvent.setup()
    await user.type(field(/min price/i), '500')
    await user.type(field(/max price/i), '100')
    await user.click(searchButton())
    expect(screen.getByText(/at least the minimum/i)).toBeInTheDocument()
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('shows an error and does not search when the end date is before the start date', async () => {
    const { onSearch } = renderFilters()
    fireEvent.change(field(/from date/i), { target: { value: '2026-12-31' } })
    fireEvent.change(field(/to date/i), { target: { value: '2026-12-20' } })
    await userEvent.click(searchButton())
    expect(screen.getByText(/on or after/i)).toBeInTheDocument()
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('removes an earlier error after the user fixes the input and searches again', async () => {
    const { onSearch } = renderFilters()
    const user = userEvent.setup()
    await user.type(field(/min price/i), 'abc')
    await user.click(searchButton())
    expect(screen.getByText(/enter a valid price/i)).toBeInTheDocument()

    await user.clear(field(/min price/i))
    await user.type(field(/min price/i), '100')
    await user.click(searchButton())
    expect(screen.queryByText(/enter a valid price/i)).not.toBeInTheDocument()
    expect(onSearch).toHaveBeenCalledTimes(1)
  })

  it('clears every field and calls onReset', async () => {
    const { onReset } = renderFilters()
    const user = userEvent.setup()
    await user.type(field(/^name$/i), 'rock')
    await user.type(field(/max price/i), '900')
    await user.click(screen.getByRole('button', { name: /clear filters/i }))

    expect(field(/^name$/i)).toHaveValue('')
    expect(field(/max price/i)).toHaveValue('')
    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it('disables Search while disabled is set', () => {
    renderFilters({ disabled: true })
    expect(searchButton()).toBeDisabled()
  })
})