import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TicketCounter } from './TicketCounter'

function renderCounter(value: number, max: number, disabled = false) {
  const onChange = vi.fn()
  render(<TicketCounter value={value} max={max} onChange={onChange} disabled={disabled} />)
  return onChange
}

const input = () => screen.getByRole('spinbutton', { name: /number of tickets/i })
const increase = () => screen.getByRole('button', { name: /increase tickets/i })
const decrease = () => screen.getByRole('button', { name: /decrease tickets/i })

describe('TicketCounter', () => {
  it('shows the current value', () => {
    renderCounter(3, 5)
    expect(input()).toHaveValue(3)
  })

  it('asks for one more ticket when plus is clicked', async () => {
    const onChange = renderCounter(2, 5)
    await userEvent.click(increase())
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it('asks for one fewer ticket when minus is clicked', async () => {
    const onChange = renderCounter(2, 5)
    await userEvent.click(decrease())
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('disables minus at 1 ticket', async () => {
    const onChange = renderCounter(1, 5)
    expect(decrease()).toBeDisabled()
    await userEvent.click(decrease())
    expect(onChange).not.toHaveBeenCalled()
  })

  it('disables plus at the number of seats available', async () => {
    const onChange = renderCounter(5, 5)
    expect(increase()).toBeDisabled()
    await userEvent.click(increase())
    expect(onChange).not.toHaveBeenCalled()
  })

  it('disables both buttons when only one seat is left', () => {
    renderCounter(1, 1)
    expect(decrease()).toBeDisabled()
    expect(increase()).toBeDisabled()
  })

  it('keeps both buttons usable between the limits', () => {
    renderCounter(3, 5)
    expect(decrease()).toBeEnabled()
    expect(increase()).toBeEnabled()
  })

  it('limits a typed value to the seats available', () => {
    const onChange = renderCounter(1, 5)
    fireEvent.change(input(), { target: { value: '9' } })
    expect(onChange).toHaveBeenCalledWith(5)
  })

  it('raises a typed 0 to 1', () => {
    const onChange = renderCounter(2, 5)
    fireEvent.change(input(), { target: { value: '0' } })
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('treats a cleared field as 1', () => {
    const onChange = renderCounter(2, 5)
    fireEvent.change(input(), { target: { value: '' } })
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('rounds a typed fraction down', () => {
    const onChange = renderCounter(1, 5)
    fireEvent.change(input(), { target: { value: '2.9' } })
    expect(onChange).toHaveBeenCalledWith(2)
  })

  it('disables the input and both buttons while disabled is set', () => {
    renderCounter(3, 5, true)
    expect(input()).toBeDisabled()
    expect(increase()).toBeDisabled()
    expect(decrease()).toBeDisabled()
  })
})