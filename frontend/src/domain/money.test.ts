import { formatMoney, multiplyMoney } from './money'

describe('formatMoney', () => {
  it('formats a decimal string as rupees with two decimals', () => {
    expect(formatMoney('1500.00')).toBe('₹1,500.00')
  })

  it('pads missing decimals', () => {
    expect(formatMoney('1500')).toBe('₹1,500.00')
    expect(formatMoney('12.5')).toBe('₹12.50')
  })

  it('formats zero and small amounts', () => {
    expect(formatMoney('0.00')).toBe('₹0.00')
    expect(formatMoney('0.1')).toBe('₹0.10')
  })

  it('returns the raw text when the value is not a number', () => {
    expect(formatMoney('abc')).toBe('abc')
    expect(formatMoney('')).toBe('')
  })
})

describe('multiplyMoney', () => {
  it('multiplies a price by a ticket count', () => {
    expect(multiplyMoney('1500.00', 2)).toBe('3000.00')
  })

  it('avoids floating point drift', () => {
    expect(multiplyMoney('0.10', 3)).toBe('0.30') // 0.1 * 3 is 0.30000000000000004 in JS
    expect(multiplyMoney('199.99', 3)).toBe('599.97')
  })

  it('accepts prices without decimals or with one decimal', () => {
    expect(multiplyMoney('1500', 2)).toBe('3000.00')
    expect(multiplyMoney('12.5', 2)).toBe('25.00')
  })

  it('returns 0.00 for zero tickets', () => {
    expect(multiplyMoney('1500.00', 0)).toBe('0.00')
  })

  it('returns 0.00 for an invalid price instead of NaN', () => {
    expect(multiplyMoney('abc', 2)).toBe('0.00')
  })
})